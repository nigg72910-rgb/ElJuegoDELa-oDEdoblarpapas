# 🎙️ Doblaje Neón: cómo ejecutarlo

Solo el anfitrión (quien enciende el juego) necesita Node.js. Tu amigo solo abre un enlace.

## Instalar el parche
1. Cierra la ventana de `iniciar.bat` y la del túnel.
2. Abre `parche.zip`, selecciona todo y cópialo dentro de tu carpeta `doblaje-neon`
   (la que tiene `iniciar.bat`). Elige **Reemplazar los archivos**.

## Cada vez que quieran jugar (Windows)
1. Doble clic en `iniciar.bat`. No cierres esa ventana.
2. Presiona Windows + R, escribe `cmd`, da Enter y pega:

       ssh -R 80:localhost:3000 nokey@localhost.run

   Si pregunta si quieres continuar, escribe `yes`.
3. Copia el enlace `https://….lhr.life` (cambia cada vez).
4. Ábrelo, crea la sala y manda a tu amigo el enlace y el código.
5. Al terminar, cierra las dos ventanas.

## Jugar
- Usen audífonos: el micrófono ya no filtra ruido ni eco, para no cortar la voz.
- El anfitrión elige el video y espera a que cargue antes de pulsar **Elegir papeles**.
- Videos de hasta 5 minutos: se doblan completos (una línea cada 8 segundos aprox.).
  Un video de 3 minutos son unas 22 líneas, 11 por persona.
- ASMR y videos de más de 5 minutos: solo un fragmento. **Empezar aquí** lo mueve.
- **Solo 45 s** acorta un video completo si no quieren grabar tanto.
- Cada toma graba 1 segundo extra al final. Den **Listo** y esperen a que se envíe.

## Si algo falla
- Aviso rojo "free tier is busy": el túnel gratis va lento. No hay que pagar.
- El enlace no abre: en la ventana del túnel presiona `q`, repite el comando y usa el enlace nuevo.
- El micrófono no aparece: entren por el enlace `https://` y permitan el micrófono.
