// Tişört, 24 çizim ve yazı yerleşimi. Çizimlerin tamamı bu site için kodla, sıfırdan çizildi.
// Her çizim merkezi (0,0) olan yaklaşık 250x250 alana oturur. Yeni çizim: CIZ'e bir işlev, fikirler.json'a aynı ad.
const TISORT = (() => {
  const RENK = [["Kırık beyaz", "#fffdf8"], ["Sarı", "#ffcf6b"], ["Açık mavi", "#a9cfe0"], ["Yeşil", "#1f7a70"], ["Lacivert", "#24304f"]];
  const koyu = r => r > 2;

  // tarz: komik | sevimli | sade. Sade'de dolgu yok, tek renk çizgi.
  function kalem(tarz, r) {
    const sade = tarz === "sade", bez = RENK[r][1], K = sade && koyu(r) ? "#fff6e8" : "#1f1b18", w = sade ? 5.5 : 7;
    const f = c => sade ? bez : c;
    const cz = `stroke="${K}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
    const s = {
      K, sade, f, cz, tarz,
      p: (d, c, ek = "") => `<path d="${d}" fill="${c ? f(c) : "none"}" ${cz} ${ek}/>`,
      kutu: (x, y, g, h, rx, c) => `<rect x="${x}" y="${y}" width="${g}" height="${h}" rx="${rx}" fill="${f(c)}" ${cz}/>`,
      o: (x, y, rx, ry, c) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f(c)}" ${cz}/>`,
      nokta: (x, y, q, c = K) => `<circle cx="${x}" cy="${y}" r="${q}" fill="${c}"/>`,
      yer: (x, y, b, ic, a = 0) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${b})">${ic}</g>`,
      yanak: (x, y, a) => tarz === "sevimli" ? `<ellipse cx="${x - a}" cy="${y}" rx="9" ry="6" fill="#e5534b" opacity=".55"/><ellipse cx="${x + a}" cy="${y}" rx="9" ry="6" fill="#e5534b" opacity=".55"/>` : ""
    };
    // Eşyaların yüzü; sade tarzda yüz yok.
    s.yuz = (x, y, b = 1, c = K) => sade ? "" : s.yer(x, y, b,
      s.nokta(-24, 0, 7, c) + s.nokta(24, 0, 7, c) + (tarz === "komik"
        ? `<path d="M-35-15l20-6M15-15h20M-9 17q12 5 21-5" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/>`
        : `<path d="M-11 13q11 11 22 0" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/>` + s.yanak(0, 14, 38)));
    return s;
  }

  const kediBas = (s, c, ic, goz) => {
    const { K, f, cz } = s;
    return `<path d="M-66-14L-62-78Q-60-84-54-79L-26-56Q0-64 26-56L54-79Q60-84 62-78L66-14Q74 52 0 54-74 52-66-14z" fill="${f(c)}" ${cz}/><path d="M-51-60l3 24 18-14zM51-60l-3 24-18-14z" fill="${f(ic)}"/><path d="M0-56v20M-15-53v13M15-53v13" stroke="${K}" stroke-width="6" stroke-linecap="round" opacity=".75"/>`
      + (goz === "uyku" ? `<path d="M-40 0q12 11 24 0M16 0q12 11 24 0" fill="none" ${cz}/>`
        : `<g fill="${f("#fffdf8")}" stroke="${K}" stroke-width="5"><ellipse cx="-28" cy="-3" rx="13" ry="15"/><ellipse cx="28" cy="-3" rx="13" ry="15"/></g><g fill="${K}"><ellipse cx="-25" cy="-2" rx="5.5" ry="10"/><ellipse cx="25" cy="-2" rx="5.5" ry="10"/></g>`
        + (goz === "mudur" ? `<path d="M-46-20l32 7M46-20l-32 7" stroke="${K}" stroke-width="8" stroke-linecap="round"/>` : ""))
      + s.yanak(0, 22, 40)
      + `<path d="M-8 17h16l-8 9z" fill="${K}"/><path d="M0 26q-3 11-15 9M0 26q3 11 15 9" fill="none" stroke="${K}" stroke-width="5" stroke-linecap="round"/><path d="M-52 18l-32-5M-52 28l-31 6M52 18l32-5M52 28l31 6" stroke="${K}" stroke-width="4" stroke-linecap="round"/>`;
  };
  const kopekBas = s => {
    const { K, f } = s, c = "#e3a765", kul = "#8a5230";
    return s.p("M-58-40Q-52-76 0-76T58-40L66 12Q66 60 0 60T-66 12z", c)
      + s.p("M-46-66Q-98-74-104-14-104 34-80 30-60 24-52-24z", kul) + s.p("M46-66Q98-74 104-14 104 34 80 30 60 24 52-24z", kul)
      + `<ellipse cx="0" cy="28" rx="36" ry="27" fill="${f("#fff1dc")}"/>`
      + `<circle cx="-27" cy="-14" r="8" fill="${K}"/><circle cx="27" cy="-14" r="8" fill="${K}"/>`
      + (s.tarz === "komik" ? `<path d="M-40-34l20-5M20-34h20" stroke="${K}" stroke-width="6" stroke-linecap="round"/>` : "") + s.yanak(0, 6, 46)
      + `<ellipse cx="0" cy="12" rx="14" ry="10" fill="${K}"/><path d="M0 20v12M0 32q-6 12-20 8M0 32q6 12 20 8" fill="none" stroke="${K}" stroke-width="5" stroke-linecap="round"/>`;
  };
  const buhar = (s, x, y) => s.p(`M${x - 26} ${y}q-16-15 0-30t0-28M${x + 26} ${y}q-16-15 0-30t0-28`);
  const yildiz = (s, x, y, b) => s.yer(x, y, b, `<path d="M0-16L5-5 16 0 5 5 0 16-5 5-16 0-5-5z" fill="${s.sade ? s.K : "#ffcf6b"}" stroke="${s.K}" stroke-width="4" stroke-linejoin="round"/>`);

  const CIZ = {
    kulaklik: s => s.p("M-72 104Q-74 34 0 34T72 104z", "#e8692c") + s.yer(0, -18, .98, kediBas(s, "#f08a4b", "#ffd2b8"))
      + `<path d="M-74-22Q-78-108 0-108T74-22" fill="none" stroke="${s.K}" stroke-width="${s.sade ? 8 : 13}" stroke-linecap="round"/>`
      + s.kutu(-92, -34, 30, 50, 14, "#1f7a70") + s.kutu(62, -34, 30, 50, 14, "#1f7a70") + s.p("M-78 18Q-76 46-42 46") + s.nokta(-36, 46, 9)
      + s.p("M-84 120L-94 58Q-95 50-87 50H87Q95 50 94 58L84 120z", "#a9cfe0") + s.p("M-112 121H112Q112 136 98 136H-98Q-112 136-112 121z", "#fffdf8")
      + `<g fill="${s.K}" transform="translate(0 90)"><ellipse cy="6" rx="12" ry="9"/><circle cx="-14" cy="-5" r="5"/><circle cx="-5" cy="-11" r="5"/><circle cx="5" cy="-11" r="5"/><circle cx="14" cy="-5" r="5"/></g>`
      + s.kutu(-70, 38, 36, 24, 12, "#f08a4b") + s.kutu(34, 38, 36, 24, 12, "#f08a4b"),
    mudur: s => s.p("M-96 136V-40Q-96-112 0-112T96-40V136z", "#e8692c") + s.p("M-62 136Q-66 44 0 40 66 44 62 136z", "#fffdf8")
      + s.yer(0, -14, .96, kediBas(s, "#d9d3c8", "#f3b9c2", s.tarz === "komik" ? "mudur" : "")) + s.p("M-14 46h28l-7 17 12 48-19 21-19-21 12-48z", "#1f7a70")
      + s.kutu(-122, 66, 52, 70, 20, "#c9541d") + s.kutu(70, 66, 52, 70, 20, "#c9541d") + s.o(-94, 70, 24, 15, "#d9d3c8") + s.o(94, 70, 24, 15, "#d9d3c8"),
    uyku: s => s.p("M-122 98Q-128 72-104 72H104Q128 72 122 98 128 134 98 134H-98Q-128 134-122 98z", "#1f7a70")
      + s.p("M-92 76Q-96-34 14-36 112-34 104 76 102 92 82 92H-76Q-92 92-92 76z", "#f08a4b") + s.p("M104 66Q118 104 70 104H6Q-10 104-10 92T6 80H56", "#f08a4b")
      + `<path d="M34-32v22M56-26v20M78-12v16" stroke="${s.K}" stroke-width="6" stroke-linecap="round" opacity=".75"/>` + s.yer(-42, 34, .82, kediBas(s, "#f08a4b", "#ffd2b8", "uyku"))
      + s.p("M-12-84h22l-22 24h22M32-112h16l-16 18h16"),

    tasma: s => s.p("M-60 134Q-66 52 0 50T60 134z", "#e3a765") + s.p("M-46 62Q0 92 46 62", null)
      + s.yer(0, -30, .96, kopekBas(s))
      + `<path d="M26 14Q66 26 76 62 82 86 74 96M74 96q-26 6-20 24t30 12 22-26-32-10M-26 14q-14 4-26 0" fill="none" stroke="${s.K}" stroke-width="18" stroke-linecap="round"/><path d="M26 14Q66 26 76 62 82 86 74 96M74 96q-26 6-20 24t30 12 22-26-32-10M-26 14q-14 4-26 0" fill="none" stroke="${s.f("#1f7a70")}" stroke-width="7" stroke-linecap="round"/>`,
    top: s => s.yer(0, -36, .96, kopekBas(s)) + s.o(0, 82, 54, 54, "#f2c230") + s.p("M-46 54Q-12 82-44 114M46 54Q12 82 44 114")
      + s.o(-46, 46, 24, 16, "#e3a765") + s.o(46, 46, 24, 16, "#e3a765"),
    pati: s => (s.sade ? "" : [[-112, 20, 11], [-96, 108, 8], [110, 34, 9], [104, 112, 12], [-66, -108, 8], [78, -106, 10]].map(q => s.nokta(q[0], q[1], q[2], "#8a5230")).join(""))
      + s.o(-78, -22, 24, 32, "#a9693c") + s.o(-30, -68, 25, 35, "#a9693c") + s.o(30, -68, 25, 35, "#a9693c") + s.o(78, -22, 24, 32, "#a9693c")
      + s.p("M0-6C38-6 52 26 72 56 94 92 62 124 30 114 10 108-10 108-30 114-62 124-94 92-72 56-52 26-38-6 0-6z", "#a9693c")
      + s.p("M0 92Q-34 68-28 46-18 28 0 46 18 28 28 46 34 68 0 92z", "#f3b9c2"),

    cay: s => buhar(s, 0, -82) + s.p("M-66-64H66Q62-20 42 8 72 40 58 84 52 104 30 104H-30Q-52 104-58 84-72 40-42 8-62-20-66-64z", "#fffdf8")
      + s.p("M-60-38H60Q55-10 42 8 72 40 58 84 52 104 30 104H-30Q-52 104-58 84-72 40-42 8-55-10-60-38z", "#d9431f") + s.p("M-112 104H112Q104 134 74 134H-74Q-104 134-112 104z", "#a9cfe0") + s.yuz(0, 52),
    kupa: s => buhar(s, -14, -66) + s.p("M62-16H92Q122-16 122 24T92 66H58V42H84Q96 42 96 24T84 8H62z", "#e8692c") + s.p("M-90-44H66V96Q66 128 34 128H-58Q-90 128-90 96z", "#e8692c")
      + s.o(-12, -44, 78, 18, "#5a3420") + s.yuz(-12, 38, 1.1),
    cezve: s => s.p("M46-34L122-92", null).replace(/stroke-width="[^"]+"/, `stroke-width="${s.sade ? 20 : 26}"`) + `<path d="M46-34L122-92" stroke="${s.f("#8a5230")}" stroke-width="${s.sade ? 9 : 12}" stroke-linecap="round"/>`
      + s.p("M-78-44H54L38-8Q76 36 58 82 52 98 34 98H-58Q-76 98-82 82-100 36-62-8z", "#d98a4e") + s.p("M-82-44Q-80-66-56-62-46-84-20-74 0-88 18-70 40-78 46-60 62-58 58-44z", "#8a5230")
      + s.p("M-12 136Q-40 128-30 110-20 118-12 100-4 118 6 110 16 128-12 136z", "#ffcf6b") + s.yuz(-12, 40, 1.05),

    acik: s => s.p("M-128-62Q-60-98 0-58 60-98 128-62V92Q60 60 0 98-60 60-128 92z", "#1f7a70") + s.p("M-112-80Q-54-108 0-70 54-108 112-80V72Q54 46 0 80-54 46-112 72z", "#fffdf8") + s.p("M0-70V80")
      + s.p("M56-98V-14L74-32 92-14V-92Q74-101 56-98z", "#e8692c") + `<path d="M-88-52Q-54-64-24-46M-88-26Q-54-38-24-20M28 24Q58 8 88 20${s.sade ? "M-88 0Q-54-12-24 6M-88 26Q-54 14-24 32" : ""}" fill="none" stroke="${s.sade ? s.K : "#b9a88c"}" stroke-width="${s.sade ? 5.5 : 7}" stroke-linecap="round"/>` + s.yuz(-54, 14, .85),
    yigin: s => s.kutu(-112, 78, 224, 56, 10, "#24304f") + s.p("M-78 80v52M78 80v52", null, s.sade ? "" : 'style="stroke:#ffcf6b"') + s.kutu(-92, 12, 196, 66, 10, "#e8692c") + s.yuz(6, 44, 1.05)
      + s.kutu(-104, -42, 182, 54, 10, "#1f7a70") + s.p("M-70-40v50M44-40v50", null, s.sade ? "" : 'style="stroke:#fffdf8"')
      + s.p("M24-88h20q14 0 14 14t-16 14H22") + s.p("M-40-96H28V-66Q28-44 6-44H-18Q-40-44-40-66z", "#fffdf8") + s.p("M-16-112q-8-8 0-16M6-112q-8-8 0-16"),
    lamba: s => s.p("M-22-18V104") + s.p("M-72 134Q-72 104-22 104T28 134z", "#8a5230") + s.p("M-58-112H14Q22-112 26-102L58-28Q62-16 50-16H-94Q-106-16-102-28L-70-102Q-66-112-58-112z", "#ffcf6b")
      + s.p("M22-14V26") + s.nokta(22, 34, 8) + s.kutu(36, 102, 88, 32, 8, "#1f7a70") + s.p("M50 118H124") + s.p("M112-112Q84-104 88-78T122-62Q106-52 88-60 64-74 74-98 86-118 112-112z", "#fffdf8", 'transform="translate(6 26)"') + s.yuz(-22, -62, .95),

    saksi: s => s.p("M0 22V-52") + s.p("M-4-26Q-96-22-104-108-12-112-4-26z", "#3aa076") + s.p("M4-50Q4-132 96-138 98-54 4-50z", "#55b98a") + s.p("M-66 34H66L48 134H-48z", "#e8692c") + s.kutu(-82, 6, 164, 36, 12, "#f08a4b") + s.yuz(0, 78),
    kaktus: s => s.p("M-34 34H-62Q-98 34-98-2V-20Q-98-36-82-36T-66-20V-6Q-66 0-58 0H-34z", "#3aa076") + s.p("M34 12H62Q70 12 70 4V-34Q70-50 86-50T102-34V8Q102 44 66 44H34z", "#3aa076")
      + s.p("M-44 84V-52Q-44-94 0-94T44-52V84z", "#55b98a") + s.p("M0-88Q-34-92-28-116-14-120-8-110 0-134 8-110 14-120 28-116 34-92 0-88z", "#f3879b")
      + s.p("M-20-62v12M22-66v12M-24 46v12M20 44v12") + s.p("M-58 88H58L46 136H-46z", "#e8692c") + s.kutu(-72, 68, 144, 28, 10, "#f08a4b") + s.yuz(0, -10, .95),
    sula: s => s.p("M44-34Q122-60 118 14 112 66 48 76").replace(/stroke-width="[^"]+"/, `stroke-width="${s.sade ? 20 : 26}"`) + `<path d="M44-34Q122-60 118 14 112 66 48 76" fill="none" stroke="${s.f("#1f7a70")}" stroke-width="${s.sade ? 9 : 12}" stroke-linecap="round"/>`
      + s.p("M-50 78L-104-40-78-52-36 22z", "#1f7a70") + s.p("M-128-36L-72-66-64-50-118-20z", "#ffcf6b") + s.p("M-52-24H58L68 116Q68 128 56 128H-50Q-62 128-62 116z", "#2a9488") + s.o(3, -24, 55, 14, "#1f7a70")
      + [[-120, 10], [-98, 32], [-122, 58]].map(q => s.p(`M${q[0]} ${q[1]}q-10 14 0 20 10-6 0-20z`, "#7cc0e0")).join("") + s.yuz(4, 52, 1.05),

    kalem: s => s.yer(6, -14, 1, s.kutu(-34, -122, 68, 34, 14, "#f3879b") + s.kutu(-34, -94, 68, 24, 2, "#d9d3c8") + s.p("M-34-70H34V62H-34z", "#f2c230") + s.p("M-34 62Q-22 52-11 62 0 52 11 62 22 52 34 62L0 128z", "#fff1dc")
      + `<path d="M-12 105L0 128 12 105z" fill="${s.K}"/>` + (s.sade ? s.p("M-11-66V58M11-66V58") : "") + s.yuz(0, -10, .82), 24) + s.p("M-46 104Q-70 88-84 106T-114 112") + s.p("M-46 104Q0 140 50 122T118 124"),
    tahta: s => s.p("M-70 92L-92 136M70 92L92 136") + s.kutu(-122, -104, 244, 196, 12, "#a9693c") + s.kutu(-104, -86, 208, 160, 4, "#2c5b4b")
      + `<path d="M-30-42Q-26-68 2-68T32-38Q32-18 12-10 0-4 0 14" fill="none" stroke="${s.sade ? s.K : "#fffdf8"}" stroke-width="13" stroke-linecap="round"/>` + s.nokta(0, 42, 9, s.sade ? s.K : "#fffdf8")
      + `<path d="M-84-60h26M-84-40h16M62 36h22M54 54h30" stroke="${s.sade ? s.K : "#fffdf8"}" stroke-width="6" stroke-linecap="round" opacity=".7"/>` + s.kutu(46, 84, 46, 16, 7, "#fffdf8"),
    zil: s => s.yer(0, 0, 1, s.p("M-16-54V-104Q-16-124 0-124T16-104V-54z", "#8a5230") + s.o(0, 92, 20, 20, "#c98a12") + s.p("M-88 84Q-62 58-60 6-58-58 0-58T60 6Q62 58 88 84 88 92 78 92H-78Q-88 92-88 84z", "#f2c230") + s.p("M-66 60H66") + s.yuz(0, 8, 1.05), 14)
      + s.p("M-108-30Q-124 0-114 34M-86-48Q-92-40-94-34M112-34Q126-8 122 22"),

    cadir: s => yildiz(s, -98, -84, 1) + yildiz(s, 96, -96, .8) + yildiz(s, 112, -34, .6) + s.p("M-12-114L0-92 12-114") + s.p("M0-92L122 118H-122z", "#e8692c") + s.p("M0-24L58 118H-58z", s.sade ? "#fff" : "#1f1b18")
      + (s.sade ? s.p("M0-24V118") : `<ellipse cx="-15" cy="66" rx="11" ry="13" fill="#fffdf8"/><ellipse cx="15" cy="66" rx="11" ry="13" fill="#fffdf8"/><circle cx="-12" cy="67" r="5.5" fill="#1f1b18"/><circle cx="18" cy="67" r="5.5" fill="#1f1b18"/>` + (s.tarz === "sevimli" ? `<path d="M-9 90q9 9 18 0" fill="none" stroke="#fffdf8" stroke-width="5" stroke-linecap="round"/>` : ""))
      + s.p("M-122 118L-128 132M122 118L128 132M-122 118H122"),
    ates: s => s.p("M-6-122Q22-88 52-56 88-16 84 24 78 92 0 92T-84 24Q-86-10-56-42-50-18-34-12-44-74-6-122z", "#e8692c") + s.p("M4-34Q48 6 46 42 42 82 0 82T-46 42Q-46 18-28 0-20 14-10 14-14-10 4-34z", "#ffcf6b") + s.yuz(0, 44, .85)
      + s.yer(0, 112, 1, s.kutu(-108, -13, 216, 26, 13, "#8a5230"), 9) + s.yer(0, 112, 1, s.kutu(-108, -13, 216, 26, 13, "#a9693c"), -9),
    dag: s => s.o(62, -66, 38, 38, "#ffcf6b") + s.p("M62-46L128 112H-10z", "#3f7f78") + s.p("M62-46L82 2 66-8 56 6 42 0z", "#fffdf8") + s.p("M-34-104L70 112H-128z", "#5b6fb5") + s.p("M-34-104L-4-42-20-52-34-34-50-50-63-42z", "#fffdf8")
      + s.p("M-128 112H128Q124 134 96 134H-96Q-124 134-128 112z", "#55b98a") + s.p("M-14 132Q-34 112-10 98T-22 70", null, s.sade ? "" : 'style="stroke:#fff1dc"') + s.yuz(-36, 18, .85),

    kol: s => s.p("M0-52Q-4-84 22-88T44-122") + s.p("M-74-52H74Q112-52 124 28 134 96 98 100 76 102 52 58H-52Q-76 102-98 100-134 96-124 28-112-52-74-52z", "#5b6fb5")
      + s.p("M-86-30h20v16h16v20h-16v16h-20v-16h-16v-20h16z", "#fffdf8") + s.o(78, -24, 9, 9, "#e8692c") + s.o(78, 16, 9, 9, "#ffcf6b") + s.o(58, -4, 9, 9, "#55b98a") + s.o(98, -4, 9, 9, "#f3879b") + s.yuz(2, 6, .8),
    zar: s => { const y = (a, b) => s.nokta(a, b, 9), alti = [-30, 30].map(a => [-34, 0, 34].map(b => y(a, b)).join("")).join("");
      return s.yer(48, -46, 1, s.kutu(-62, -62, 124, 124, 24, "#ffcf6b") + (s.sade ? alti : s.yuz(0, -4, 1.1)), 14) + s.yer(-38, 58, 1.06, s.kutu(-62, -62, 124, 124, 24, "#e8692c") + (s.sade ? alti : alti.replaceAll(s.K, "#fffdf8")), -11); },
    pil: s => s.p("M-118 40Q-128 96-74 104T-10 128 40 118").replace(/stroke-width="[^"]+"/, `stroke-width="${s.sade ? 5.5 : 10}"`) + s.kutu(38, 104, 34, 28, 6, "#fffdf8") + s.p("M72 111h14M72 125h14") + s.kutu(94, -34, 26, 52, 8, "#1f1b18")
      + s.kutu(-118, -74, 214, 134, 26, "#fffdf8") + s.kutu(-100, -56, 38, 98, 12, "#e5432f") + s.yuz(20, -14, 1.2) + (s.sade ? s.p("M-40-56V42M0-56V42M40-56V42", null, 'stroke-dasharray="2 16"') : "")
  };

  const kalp = (x, y, b, a) => `<path transform="translate(${x} ${y}) rotate(${a}) scale(${b})" d="M0 18Q-26 0-20-14-10-24 0-10 10-24 20-14 26 0 0 18z" fill="#e5534b" stroke="#1f1b18" stroke-width="6" stroke-linejoin="round"/>`;
  function cizim(ad, tarz, r) {
    const s = kalem(tarz, r);
    let ic = CIZ[ad](s);
    if (tarz === "sevimli") ic += kalp(-138, -100, .9, -14) + kalp(140, 84, .7, 14);
    // Koyu kumaşta siyah çizgi kaybolmasın: çizimin arkasına çıkartma gibi açık kenar.
    return tarz !== "sade" && koyu(r) ? `<g class="kenar">${ic}</g>${ic}` : ic;
  }

  let ctx;
  const olc = (t, kalin) => { ctx ??= document.createElement("canvas").getContext("2d"); ctx.font = `${kalin} 100px Inter,sans-serif`; return ctx.measureText(t).width / 100; };
  const kacis = t => t.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  function yazi(metin, tarz, r) {
    const sat = metin.split("/"), sade = tarz === "sade", kalin = sade ? 600 : 800;
    const b = Math.min(sade ? 50 : [0, 72, 66, 60][sat.length], 276 / Math.max(...sat.map(t => olc(t, kalin) - (sade ? .02 : .035) * t.length)));
    const y0 = (sade ? 448 : 466) - (sat.length - 1) * b * .48;
    return `<g text-anchor="middle" font-weight="${kalin}" font-size="${b.toFixed(1)}" letter-spacing="${sade ? "-.02em" : "-.035em"}" fill="${koyu(r) ? "#fff6e8" : "#1f1b18"}">${sat.map((t, i) => `<text x="300" y="${(y0 + b * .36 + i * b * .97).toFixed(1)}">${kacis(t)}</text>`).join("")}</g>`;
  }

  function tisort({ yazi: metin, cizim: ad, tarz, renk, kirp = "14 50 572 572", ek = "" }) {
    const c = RENK[renk][1], g = koyu(renk) ? "#fff2" : "#0002";
    return `<svg viewBox="${kirp}" font-family="Inter,sans-serif" ${ek}><path d="M205 62L92 104 20 236 112 288 140 246V600Q140 618 158 618H442Q460 618 460 600V246L488 288 580 236 508 104 395 62Q300 146 205 62z" fill="${c}"/><path d="M205 62Q300 146 395 62L378 56Q300 122 222 56z" fill="#0000002e"/><path d="M140 246Q148 210 140 180M460 246Q452 210 460 180" stroke="${g}" stroke-width="5" fill="none"/><path d="M140 588H460" stroke="${g}" stroke-width="4"/><g transform="translate(300 ${tarz === "sade" ? 258 : 246}) scale(${tarz === "sade" ? .74 : .86})">${cizim(ad, tarz, renk)}</g>${metin ? yazi(metin, tarz, renk) : ""}</svg>`;
  }
  return { RENK, CIZ, tisort, cizim };
})();
if (typeof module !== "undefined") module.exports = TISORT;
