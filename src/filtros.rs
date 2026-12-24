use super::BUFFER;
type Color = [f32; 4];
fn ruido(mut x: u32) -> f32 {
    x ^= x >> 16;
    x = x.wrapping_mul(0x7feb352d);
    x ^= x >> 15;
    x = x.wrapping_mul(0x846ca68b);
    x ^= x >> 16;
    x as f32 / u32::MAX as f32
}
fn gris(c: Color) -> f32 {
    c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722
}
fn rgb(d: &[u8], i: usize) -> Color {
    [
        d[i] as f32,
        d[i + 1] as f32,
        d[i + 2] as f32,
        d[i + 3] as f32,
    ]
}
fn mono(v: f32, a: f32) -> Color {
    [v, v, v, a]
}
fn escribir(d: &mut [u8], i: usize, c: Color) {
    for j in 0..4 {
        d[i + j] = c[j].round() as u8
    }
}
fn suma(t: &mut Color, c: Color, k: f32) {
    let a = c[3] * k;
    for j in 0..3 {
        t[j] += c[j] * a
    }
    t[3] += a
}
fn media(mut t: Color, n: f32) -> Color {
    if t[3] > 0. {
        for j in 0..3 {
            t[j] /= t[3]
        }
    }
    t[3] /= n;
    t
}
struct Imagen<'a> {
    d: &'a [u8],
    w: i32,
    h: i32,
}
impl Imagen<'_> {
    fn get(&self, x: i32, y: i32) -> Color {
        rgb(
            self.d,
            4 * (x.clamp(0, self.w - 1) + y.clamp(0, self.h - 1) * self.w) as usize,
        )
    }
    fn muestra(&self, x: f32, y: f32) -> Color {
        let u = x.floor() as i32;
        let v = y.floor() as i32;
        let a = x - u as f32;
        let b = y - v as f32;
        let mut t = [0.; 4];
        for (i, p) in [(0, 1. - a), (1, a)] {
            for (j, q) in [(0, 1. - b), (1, b)] {
                suma(&mut t, self.get(u + i, v + j), p * q)
            }
        }
        media(t, 1.)
    }
}
// Ventana deslizante con alfa premultiplicado y extensión de los bordes.
fn caja(src: &[u8], dst: &mut [u8], w: usize, h: usize, r: i32, vertical: bool) {
    let (l, n, paso, salto) = if vertical { (h, w, w, 1) } else { (w, h, 1, w) };
    for y in 0..n {
        let idx = |x: i32| 4 * (y * salto + x.clamp(0, l as i32 - 1) as usize * paso);
        let mut t = [0.; 4];
        for x in -r..=r {
            suma(&mut t, rgb(src, idx(x)), 1.)
        }
        for x in 0..l as i32 {
            escribir(dst, idx(x), media(t, (2 * r + 1) as f32));
            suma(&mut t, rgb(src, idx(x - r)), -1.);
            suma(&mut t, rgb(src, idx(x + r + 1)), 1.);
        }
    }
}
fn suavizar(d: &[u8], out: &mut [u8], w: usize, h: usize, r: i32, pases: usize) {
    let mut tmp = vec![0; d.len()];
    for j in 0..pases {
        caja(if j == 0 { d } else { out }, &mut tmp, w, h, r, false);
        caja(&tmp, out, w, h, r, true)
    }
}
#[no_mangle]
pub extern "C" fn filtrar(w: i32, h: i32, id: u32, p: f32, q: f32) {
    if w <= 0 || h <= 0 || w as i64 * h as i64 > 10000000 || id > 22 {
        return;
    }
    BUFFER.with(|buf| {
        let mut bytes = buf.borrow_mut();
        let n = (w * h * 4) as usize;
        if bytes.len() != 2 * n {
            return;
        }
        let (src, dst) = bytes.split_at_mut(n);
        let im = Imagen { d: src, w, h };
        let rad = (p.round() as i32).clamp(1, 100);
        if matches!(id, 0 | 3 | 5 | 17) {
            let r = if id == 3 {
                rad
            } else {
                (rad as f32 * 0.58).round().max(1.) as i32
            };
            suavizar(
                src,
                dst,
                w as usize,
                h as usize,
                r,
                if id == 3 { 1 } else { 3 },
            );
            if id == 0 || id == 3 {
                return;
            }
        }
        let cx = (w - 1) as f32 / 2.;
        let cy = (h - 1) as f32 / 2.;
        let ang = q.to_radians();
        let (si, co) = ang.sin_cos();
        for y in 0..h {
            for x in 0..w {
                let i = ((y * w + x) * 4) as usize;
                let c = rgb(src, i);
                let a = c[3];
                let u = x as f32;
                let v = y as f32;
                let dx = u - cx;
                let dy = v - cy;
                let dist = ((dx / (cx + 0.5)).powi(2) + (dy / (cy + 0.5)).powi(2)).sqrt();
                let mut o = c;
                match id {
                    1 | 2 => {
                        let mut t = [0.; 4];
                        let count = rad.clamp(3, 41);
                        for j in 0..count {
                            let s = j as f32 / (count - 1) as f32 - 0.5;
                            let (xx, yy) = if id == 1 {
                                (u + co * s * p, v + si * s * p)
                            } else {
                                (u + dx * s * p / 100., v + dy * s * p / 100.)
                            };
                            suma(&mut t, im.get(xx.round() as i32, yy.round() as i32), 1.)
                        }
                        o = media(t, count as f32)
                    }
                    4 | 5 => {
                        let blur = if id == 5 {
                            rgb(dst, i)
                        } else {
                            let mut t = [0.; 4];
                            for (xx, yy) in [(x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)] {
                                suma(&mut t, im.get(xx, yy), 1.)
                            }
                            media(t, 4.)
                        };
                        let k = if id == 4 { p } else { q } / 100.;
                        for j in 0..3 {
                            o[j] += k * (c[j] - blur[j])
                        }
                    }
                    6 | 21 => {
                        for j in 0..3 {
                            let seed = if id == 6 {
                                i + j
                            } else {
                                ((y / rad) * w + x / rad) as usize
                            };
                            let amp = if id == 6 { p } else { q };
                            o[j] += (ruido(seed as u32 + 42) - 0.5) * amp * 2.
                        }
                    }
                    7 => {
                        let mut t = [0.; 4];
                        for yy in -1..=1 {
                            for xx in -1..=1 {
                                let z = im.get(x + xx, y + yy);
                                if (gris(z) - gris(c)).abs() <= p {
                                    suma(&mut t, z, 1.)
                                }
                            }
                        }
                        let m = media(t, 1.);
                        o[..3].copy_from_slice(&m[..3])
                    }
                    8 | 18 => {
                        let r = rad.min(3);
                        let mut vals = [0u8; 49];
                        for j in 0..3 {
                            let mut k = 0;
                            for yy in -r..=r {
                                for xx in -r..=r {
                                    let z = im.get(x + xx, y + yy);
                                    if z[3] > 0. {
                                        vals[k] = z[j] as u8;
                                        k += 1
                                    }
                                }
                            }
                            if k > 0 {
                                let m = *vals[..k].select_nth_unstable(k / 2).1 as f32;
                                o[j] = if id == 8 {
                                    m
                                } else {
                                    (m * q / 255.).round() * 255. / q.max(1.)
                                }
                            }
                        }
                    }
                    9 => o = im.muestra(u + p * (v * std::f32::consts::TAU / q.max(1.)).sin(), v),
                    10 => {
                        let (s, k) = (p.to_radians() * (1. - dist).max(0.).powi(2)).sin_cos();
                        o = im.muestra(cx + k * dx - s * dy, cy + s * dx + k * dy)
                    }
                    11 => {
                        let k = 1. - p / 200. * (1. - dist * dist).max(0.);
                        o = im.muestra(cx + dx * k, cy + dy * k)
                    }
                    12 => o = im.get(x / rad * rad + rad / 2, y / rad * rad + rad / 2),
                    13 => {
                        let mut best = f32::MAX;
                        for yy in y / rad - 1..=y / rad + 1 {
                            for xx in x / rad - 1..=x / rad + 1 {
                                let seed = (xx as u32).wrapping_mul(17389)
                                    ^ (yy as u32).wrapping_mul(9721);
                                let sx = (xx as f32 + ruido(seed ^ 51)) * p;
                                let sy = (yy as f32 + ruido(seed ^ 842)) * p;
                                let d = (u - sx).powi(2) + (v - sy).powi(2);
                                if d < best {
                                    best = d;
                                    o = im.get(sx as i32, sy as i32)
                                }
                            }
                        }
                    }
                    14 => {
                        o = mono(
                            128. + (gris(im.get(x + 1, y + 1)) - gris(im.get(x - 1, y - 1))) * p
                                / 100.,
                            a,
                        )
                    }
                    15 => {
                        let gx = gris(im.get(x + 1, y)) - gris(im.get(x - 1, y));
                        let gy = gris(im.get(x, y + 1)) - gris(im.get(x, y - 1));
                        o = mono((gx * gx + gy * gy).sqrt() * p / 100., a)
                    }
                    16 => {
                        for j in 0..3 {
                            if c[j] >= p {
                                o[j] = 255. - c[j]
                            }
                        }
                    }
                    17 => o = mono(255. * gris(c) / (gris(rgb(dst, i)) + 1.).max(1.), a),
                    19 => {
                        let z = (u % p / p - 0.5).powi(2) + (v % p / p - 0.5).powi(2);
                        o = mono(
                            if z < (1. - gris(c) / 255.) * 0.34 {
                                0.
                            } else {
                                255.
                            },
                            a,
                        )
                    }
                    20 => {
                        let k = 1. - (dist - q / 100.).max(0.).powi(2) * p / 100.;
                        for j in 0..3 {
                            o[j] *= k
                        }
                    }
                    22 => {
                        o[0] = im.get(x + rad, y)[0];
                        o[2] = im.get(x - rad, y)[2]
                    }
                    _ => {}
                }
                escribir(dst, i, o)
            }
        }
    })
}
#[test]
fn filtros_completos() {
    super::reservar(4 * 11 * 9);
    BUFFER.with(|b| {
        for (j, c) in b.borrow_mut()[..396].chunks_exact_mut(4).enumerate() {
            c.copy_from_slice(&[(j * 17) as u8, (j * 7) as u8, 120, 255])
        }
    });
    for id in 0..23 {
        filtrar(11, 9, id, 3., 20.);
        BUFFER.with(|b| assert!(b.borrow()[396..].chunks_exact(4).all(|c| c[3] == 255)))
    }
}
