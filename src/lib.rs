use std::cell::RefCell;
thread_local! { static BUFFER:RefCell<Vec<u8>>=RefCell::new(Vec::new()); }

// Dos planos RGBA consecutivos. La vista JS se renueva tras cada reserva.
#[no_mangle]
pub extern "C" fn reservar(n: usize) -> *mut u8 {
    BUFFER.with(|b| {
        let mut b = b.borrow_mut();
        b.resize(n * 2, 0);
        b.as_mut_ptr()
    })
}
fn ajustar(c: &mut [u8], luz: f32, contraste: f32, sat: f32) {
    let gris = 0.2126 * c[0] as f32 + 0.7152 * c[1] as f32 + 0.0722 * c[2] as f32;
    for v in &mut c[..3] {
        let x = gris + (*v as f32 - gris) * sat;
        *v = ((x - 128.) * contraste + 128. + luz).round() as u8;
    }
}
#[no_mangle]
pub extern "C" fn componer(luz: f32, contraste: f32, sat: f32, opacidad: f32, modo: u32) {
    BUFFER.with(|b| {
        let mut b = b.borrow_mut();
        let n = b.len() / 2;
        let (base, capa) = b.split_at_mut(n);
        for (d, s) in base.chunks_exact_mut(4).zip(capa.chunks_exact_mut(4)) {
            let a = s[3] as f32 / 255. * opacidad;
            if a == 0. {
                continue;
            }
            ajustar(s, luz, contraste, sat);
            let fondo = d[3] as f32 / 255.;
            let alpha = a + fondo * (1. - a);
            for i in 0..3 {
                let x = d[i] as f32;
                let y = s[i] as f32;
                let mezcla = match modo {
                    1 => x * y / 255.,
                    2 => 255. - (255. - x) * (255. - y) / 255.,
                    3 => x.min(y),
                    4 => x.max(y),
                    5 => (x - y).abs(),
                    6 => {
                        if x < 128. {
                            2. * x * y / 255.
                        } else {
                            255. - 2. * (255. - x) * (255. - y) / 255.
                        }
                    }
                    7 => (x + y).min(255.),
                    8 => x + y - 2. * x * y / 255.,
                    9 => {
                        if y < 128. {
                            2. * x * y / 255.
                        } else {
                            255. - 2. * (255. - x) * (255. - y) / 255.
                        }
                    }
                    _ => y,
                };
                d[i] = ((x * fondo * (1. - a) + a * ((1. - fondo) * y + fondo * mezcla)) / alpha)
                    .round() as u8;
            }
            d[3] = (alpha * 255.).round() as u8;
        }
    })
}
#[test]
fn gris() {
    let mut p = [255, 0, 0, 255];
    ajustar(&mut p, 0., 1., 0.);
    assert_eq!(p, [54, 54, 54, 255]);
}
#[test]
fn capas() {
    reservar(4);
    BUFFER.with(|b| {
        b.borrow_mut()
            .copy_from_slice(&[0, 0, 255, 255, 255, 0, 0, 255])
    });
    componer(0., 1., 1., 0.5, 0);
    BUFFER.with(|b| assert_eq!(b.borrow()[..4], [128, 0, 128, 255]));
}

// Región conexa con cuatro vecinos y tolerancia por canal RGBA.
#[no_mangle]
pub extern "C" fn varita(w: usize, seed: usize, tol: u8) {
    BUFFER.with(|buf| {
        let mut bytes = buf.borrow_mut();
        let n = bytes.len() / 8;
        if w == 0 || seed >= n || w > n {
            return;
        }
        let (src, mask) = bytes.split_at_mut(n * 4);
        mask.fill(0);
        let mut pila = vec![seed];
        mask[seed * 4 + 3] = 255;
        while let Some(k) = pila.pop() {
            let mut visitar = |j: usize| {
                if mask[4 * j + 3] == 0
                    && (0..4).all(|c| src[4 * j + c].abs_diff(src[4 * seed + c]) <= tol)
                {
                    mask[4 * j + 3] = 255;
                    pila.push(j);
                }
            };
            if k % w > 0 {
                visitar(k - 1)
            }
            if k % w + 1 < w && k + 1 < n {
                visitar(k + 1)
            }
            if k >= w {
                visitar(k - w)
            }
            if k + w < n {
                visitar(k + w)
            }
        }
    })
}
#[test]
fn region() {
    reservar(16);
    BUFFER.with(|b| {
        b.borrow_mut()[..16]
            .copy_from_slice(&[0, 0, 0, 255, 255, 0, 0, 255, 0, 0, 0, 252, 0, 0, 0, 255])
    });
    varita(2, 0, 1);
    BUFFER.with(|b| assert_eq!(b.borrow()[31], 0));
    varita(2, 0, 3);
    BUFFER.with(|b| assert_eq!(b.borrow()[31], 255));
}

// El corrector suma el detalle de la muestra a la iluminación local de destino.
// Entrada: muestra, versión suavizada de la muestra y destino suavizado.
#[no_mangle]
pub extern "C" fn corregir(n: usize) {
    BUFFER.with(|buf| {
        let mut b = buf.borrow_mut();
        if n > b.len() / 3 {
            return;
        }
        for j in 0..n {
            if j % 4 != 3 {
                b[j] = (b[j] as i16 - b[n + j] as i16 + b[2 * n + j] as i16).clamp(0, 255) as u8;
            }
        }
    })
}
#[no_mangle]
pub extern "C" fn exposicion(aclarar: bool) {
    BUFFER.with(|buf| {
        let mut b = buf.borrow_mut();
        let n = b.len() / 2;
        for c in b[..n].chunks_exact_mut(4) {
            for v in &mut c[..3] {
                let x = *v as f32 / 255.;
                *v = (255. * if aclarar { x.sqrt() } else { x * x }).round() as u8;
            }
        }
    })
}
#[test]
fn detalle() {
    reservar(8);
    BUFFER.with(|b| {
        b.borrow_mut()[..12]
            .copy_from_slice(&[80, 40, 255, 255, 70, 100, 10, 255, 150, 20, 120, 255])
    });
    corregir(4);
    BUFFER.with(|b| assert_eq!(b.borrow()[..4], [160, 0, 255, 255]));
    exposicion(false);
    BUFFER.with(|b| assert_eq!(b.borrow()[..4], [100, 0, 255, 255]));
}
#[test]
fn fusiones() {
    reservar(4);
    for (m, esperado) in [
        (3, 60),
        (4, 160),
        (5, 100),
        (6, 75),
        (7, 220),
        (8, 145),
        (9, 110),
    ] {
        BUFFER.with(|b| {
            b.borrow_mut()
                .copy_from_slice(&[60, 60, 60, 255, 160, 160, 160, 255])
        });
        componer(0., 1., 1., 1., m);
        BUFFER.with(|b| assert_eq!(b.borrow()[0], esperado));
    }
}

// Tres tablas de 256 valores y siete pares de tono y saturación.
thread_local! { static TABLA:RefCell<[f32;782]>=RefCell::new([0.;782]); }
#[no_mangle]
pub extern "C" fn tabla() -> *mut f32 {
    TABLA.with(|t| t.borrow_mut().as_mut_ptr())
}
fn tono(rgb: &mut [f32; 3], hs: &[f32]) {
    let [r, g, b] = *rgb;
    let v = r.max(g).max(b);
    let d = v - r.min(g).min(b);
    if d < 0.001 {
        return;
    }
    let h = if v == r {
        ((g - b) / d + 6.) % 6.
    } else if v == g {
        (b - r) / d + 2.
    } else {
        (r - g) / d + 4.
    };
    let sector = h.floor() as usize % 6;
    let f = h.fract();
    let mix =
        |j: usize| hs[j] + hs[2 + sector * 2 + j] * (1. - f) + hs[2 + (sector + 1) % 6 * 2 + j] * f;
    let hue = (h + mix(0) / 60. + 12.) % 6.;
    let chroma = (d * (1. + mix(1) / 100.)).clamp(0., v);
    for (c, offset) in rgb.iter_mut().zip([5., 3., 1.]) {
        let k = (hue + offset) % 6.;
        *c = v - chroma * k.min(4. - k).clamp(0., 1.);
    }
}
#[no_mangle]
pub extern "C" fn revelar(opacidad: f32, mask: bool, umbral: i32) {
    TABLA.with(|t| {
        BUFFER.with(|buf| {
            let lut = t.borrow();
            let hs = &lut[768..];
            let selectivo = hs.iter().any(|v| *v != 0.);
            let mut data = buf.borrow_mut();
            let n = data.len() / 2;
            let (base, m) = data.split_at_mut(n);
            for (c, s) in base.chunks_exact_mut(4).zip(m.chunks_exact(4)) {
                if c[3] == 0 {
                    continue;
                }
                let a = opacidad * if mask { s[3] as f32 / 255. } else { 1. };
                let mut rgb = [
                    lut[c[0] as usize],
                    lut[256 + c[1] as usize],
                    lut[512 + c[2] as usize],
                ];
                if selectivo {
                    tono(&mut rgb, hs)
                }
                if umbral >= 0 {
                    let l = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
                    rgb = [if l >= umbral as f32 { 255. } else { 0. }; 3]
                }
                for j in 0..3 {
                    c[j] = (c[j] as f32 * (1. - a) + rgb[j] * a).round() as u8
                }
            }
        })
    })
}
#[test]
fn revelar_rgb() {
    reservar(8);
    TABLA.with(|t| {
        let mut lut = t.borrow_mut();
        for j in 0..768 {
            lut[j] = (j % 256) as f32
        }
        lut[770] = 120.;
    });
    BUFFER.with(|b| {
        b.borrow_mut()
            .copy_from_slice(&[255, 0, 0, 180, 255, 0, 0, 200, 0, 0, 0, 255, 0, 0, 0, 0])
    });
    revelar(1., true, -1);
    BUFFER.with(|b| assert_eq!(b.borrow()[..8], [0, 255, 0, 180, 255, 0, 0, 200]));
    revelar(1., false, 100);
    BUFFER.with(|b| assert_eq!(b.borrow()[..4], [255, 255, 255, 180]));
}
mod filtros;

// Vértices normalizados de polígonos y estrellas, con el primer vértice arriba.
thread_local! { static FIGURA:RefCell<[f32;256]>=RefCell::new([0.;256]); }
#[no_mangle]
pub extern "C" fn vertices(lados: usize, radio: f32) -> *const f32 {
    FIGURA.with(|b| {
        let mut puntos = b.borrow_mut();
        let estrella = radio > 0.;
        let n = lados.clamp(3, 64) * if estrella { 2 } else { 1 };
        for j in 0..n {
            let (s, c) = (j as f32 * std::f32::consts::TAU / n as f32).sin_cos();
            let r = if estrella && j % 2 == 1 {
                radio.min(1.)
            } else {
                1.
            };
            puntos[j * 2] = s * r;
            puntos[j * 2 + 1] = -c * r;
        }
        puntos.as_ptr()
    })
}
#[test]
fn estrella() {
    vertices(5, 0.4);
    FIGURA.with(|b| {
        let v = b.borrow();
        assert_eq!(v[1], -1.);
        assert!((v[2].hypot(v[3]) - 0.4).abs() < 0.0001)
    });
}
