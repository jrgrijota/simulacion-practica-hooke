# Ley de Hooke — Práctica de laboratorio

Práctica de laboratorio simulada para **Física y Química de ESO y 1.º de Bachillerato**: se cuelgan
pesas de un muelle, se lee su alargamiento en una regla de 1 mm, se representa F frente a Δl y se
halla la **constante elástica k** con su incertidumbre. Forma parte de la gama **Prácticas de
laboratorio** de [simulaciencia.es](https://simulaciencia.es).

## Niveles y curso

- **Guiada:** ocho pasos con su porqué y un cuaderno que revisa cada lectura y cada cálculo (valor,
  cifras y unidad). Usa los muelles de práctica **A, B y C**.
- **Libre:** solo los instrumentos y el número de muelle, sin cuaderno ni corrección, para trabajar
  con el guion en papel. Usa los **30 muelles numerados** (uno por alumno). Sus constantes no
  coinciden con las de los muelles de práctica; la clave va en la guía docente (`js/muelles.js`).
- **ESO:** Δl ± 1 mm, puntos en papel milimetrado, recta a ojo por el origen y k con su pendiente.
- **Bachillerato:** Δl ± 0,7 mm, barras de incertidumbre, mínimos cuadrados con k ± u(k) y ordenada
  en el origen compatible o no con cero.

Enlace directo: `?nivel=guiada|libre&curso=eso|bach&muelle=A|B|C|1…30`.

## Cómo se maneja

- El **portapesas** y los **discos** de 10 g se arrastran. Al llegar al gancho la carga queda en la
  mano: hay que **bajarla despacio** hasta que el muelle la sostenga (el indicador «Tu mano nota» se
  vacía). Si se suelta antes, cae, baja hasta el doble y oscila; con mucha carga pasa el **límite
  elástico** y el muelle queda deformado.
- Los discos se quitan de uno en uno arrastrando el de arriba, y la carga se frena tocándola con la
  mano. En el banco no hay botones: los de **+ Pesa**, **− Pesa**, **Sujetar** y **Colgar objeto** son
  la vía de teclado y solo aparecen al recibir el foco (con ellos la carga se acompaña siempre).
- El **ojo** se arrastra (o se mueve con las flechas) por su carril. La vista ampliada ×5 enseña lo que
  se ve desde esa altura: el índice está 3 mm por delante de la regla, así que fuera de su altura hay
  **paralaje**.
- Reto final: usar el muelle ya calibrado como dinamómetro para hallar la masa del **objeto misterioso**.

## Modelo físico

- Escala única de 2 px/mm, vista frontal. F = m · g con g = 9,80 m/s²; el portapesas cuenta (10 g).
- Oscilador amortiguado con masa efectiva del muelle; sin ruido oculto: toda desviación tiene una
  causa visible (paralaje, leer mientras oscila, soltar de golpe, muelle deformado, olvidar el portapesas).
- Por encima del límite elástico el muelle conserva k y gana longitud en reposo.

## Licencia

Código: [MIT](LICENSE). Contenido: ver [LICENSE-CONTENT.md](LICENSE-CONTENT.md). Autor: Juan Ramón Grijota.
