// Muelles de la práctica «Ley de Hooke».
// Guiada: muelles de práctica con letra (A, B, C). Libre: los 30 numerados, uno por alumno.
// Las constantes de los dos juegos no coinciden, para que la Guiada no revele la clave de la Libre.
// Campos: k (N/m), l0 (mm, posición del índice en la regla con el muelle colgado y sin carga),
// lim (alargamiento máximo elástico en mm), obj (masa del objeto misterioso en g).
// La clave de los numerados va en la guía docente.
window.MUELLES = {
  guiada: {
    A: { k: 24.0, l0: 46.0, lim: 70, obj: 73 },
    B: { k: 15.0, l0: 52.0, lim: 100, obj: 58 },
    C: { k: 32.0, l0: 41.0, lim: 52, obj: 84 }
  },
  libre: [
    [10,51.5,164,41],[31,51,53,61],[22.5,45,76,69],[36.5,43.5,47,56],[19,52.5,86,75],
    [37,53,46,67],[38.5,41,42,78],[30.5,51,53,55],[18.5,48.5,94,55],[19.5,46.5,84,48],
    [35.5,43,46,51],[38,43,45,55],[37.5,51.5,44,55],[17,52,97,55],[27,44,61,68],
    [9.5,40.5,182,55],[10.5,47,160,77],[34,47.5,49,80],[26,50.5,66,53],[35,46.5,47,55],
    [39.5,54,41,45],[20,44.5,84,52],[20.5,47,79,81],[13.5,51.5,123,76],[16.5,44,103,35],
    [18,49.5,89,72],[33.5,47.5,48,84],[17.5,42.5,95,56],[33,48.5,53,63],[39,43,44,83]
  ].reduce(function (o, m, i) { o[i + 1] = { k: m[0], l0: m[1], lim: m[2], obj: m[3] }; return o; }, {})
};
