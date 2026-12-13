<!doctype html>
<html lang="es">

<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <link rel="manifest" href="manifest.json"><link rel="icon" href="icono-192.png"><meta name="theme-color" content="#000000">
<title>Dark Lantern</title>
  <meta name="claude:search" content="Juego de supervivencia por oleadas en pixel art para teléfono, parecido al género de Brotato. Te mueves con un joystick, atacas solo y compras mejoras entre oleadas.">
  <style>
    :root {
      color-scheme: dark;
      --bg: #000;
      --fg: #eee;
      --card: #1c1c1c;
      --gold: #fff
    }

    html,
    body {
      margin: 0;
      height: 100%;
      overflow: hidden;
      background: var(--bg);
      color: var(--fg);
      font: bold 15px monospace;
      user-select: none;
      -webkit-user-select: none
    }

    body {
      box-sizing: border-box;
      padding: env(safe-area-inset-top, 0) 0 env(safe-area-inset-bottom, 0)
    }

    #w {
      position: relative;
      height: 100%
    }

    canvas {
      width: 100%;
      height: 100%;
      display: block;
      touch-action: none;
      image-rendering: pixelated
    }

    #hb[hidden] {
      display: none
    }

    #m {
      position: absolute;
      inset: 0;
      overflow: auto;
      background: #000e;
      padding: 16px;
      text-align: center
    }

    #m h2 {
      color: var(--gold)
    }

    button {
      display: block;
      width: 100%;
      max-width: 360px;
      margin: 10px auto;
      padding: 13px;
      font: bold 15px monospace;
      color: #eee;
      background: #1c1c1c padding-box;
      border: 10px solid transparent;
      border-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='15' height='15' shape-rendering='crispEdges' fill='%23ddd'%3E%3Cpath id='c' d='M1 4h2v1H1zM3 3h1v1H3zM4 1h1v2H4zM1 1h1v1H1z'/%3E%3Cuse href='%23c' transform='matrix(-1 0 0 1 15 0)'/%3E%3Cuse href='%23c' transform='matrix(1 0 0 -1 0 15)'/%3E%3Cuse href='%23c' transform='matrix(-1 0 0 -1 15 15)'/%3E%3Cpath d='M5 1h5v1H5zM5 13h5v1H5zM1 5h1v5H1zM13 5h1v5h-1z'/%3E%3C/svg%3E") 5 stretch;
      image-rendering: pixelated;
      padding: 5px
    }

    h3 {
      font: bold 18px Georgia, serif;
      margin: 22px auto 4px;
      max-width: 360px;
      border-bottom: 2px solid #666;
      padding-bottom: 6px
    }

    .go {
      margin-top: 48px
    }

    #hb {
      background: #ffb43a padding-box;
      color: #1a0f00;
      filter: drop-shadow(0 0 6px #ffb43a)
    }

    button:active {
      transform: translateY(3px);
      box-shadow: none
    }

    button:disabled {
      opacity: .4
    }
  </style>
</head>

<body>
  <div id="w"><canvas id="c"></canvas>
    <div id="m"></div><button id="hb" hidden style="position:absolute;top:8px;right:8px;width:auto;margin:0;padding:8px 12px">Inicio</button>
  </div>
  <script>
    const cv = document.getElementById('c'),
      g = cv.getContext('2d'),
      M = document.getElementById('m'),
      R = Math.random;

    // ============ 1. AJUSTES: cambia estos números para probar ============
    const CONFIG = {
      cadaMegaJefe: 50,    // cada cuántas oleadas aparece el MEGA JEFE
      vidaMegaJefe: 14,    // multiplicador de vida del mega jefe
      probCofre: .6,       // probabilidad de cofre de luz en cada oleada (0 a 1)
      precioCofre: 20,     // precio base del cofre (suma 1 por oleada)
      suavidad: 9, // movimiento: más alto = responde más rápido
      zonaMuerta: .18, // cuánto hay que mover el joystick para caminar
      rangoMago: 115, // alcance de los orbes del mago
      rangoInvocador: 95, // hasta dónde se alejan los bichos
      duracionFarol: 8, // segundos que dura un farol encendido
      vidaJefe: 8 // multiplicador de vida de los jefes
    };
    const JEFES = ['El Embestidor', 'El Nigromante', 'La Reina Araña', 'El Espectro'];

    // ============ 2. COLORES Y DIBUJOS (cada letra es un color) ============
    const PAL = {
        k: '#000',
        w: '#fff',
        y: '#eee',
        o: '#999',
        p: '#777',
        g: '#bbb',
        r: '#555',
        b: '#ccc',
        a: '#ccc',
        d: '#333'
      },
      S = 640;
    const spr = s => {
      const r = s.split('/'),
        c = document.createElement('canvas');
      c.width = r[0].length;
      c.height = r.length;
      const x = c.getContext('2d');
      r.forEach((l, j) => [...l].forEach((ch, i) => {
        if (PAL[ch]) {
          x.fillStyle = PAL[ch];
          x.fillRect(i, j, 1, 1)
        }
      }));
      return c
    };
    const KN = 0;
    const HERO = [spr('......kkkk....../.....kwwwwk...../.....kkwwkk...../...kkkkkkkkkk.../..kwwaaaaaawwk../..kwaaaaaaaawk../..kkkkkkkkkkkk../..kwawkkkkwawk../..kkaaaaaaaakk../.kwkkddddddkkwk./kwwakaaaaaakawwk/kaakkaawwaakkaak/.kkkkddddddkkkk./...kaaakkaaak.../...kaak..kaak.../..kkkk....kkkk..'), spr('......kkkk....../.....kwwwwk...../.....kkwwkk...../...kkkkkkkkkk.../..kwwaaaaaawwk../..kwaaaaaaaawk../..kkkkkkkkkkkk../..kwawkkkkwawk../..kkaaaaaaaakk../.kwkkddddddkkwk./kwwakaaaaaakawwk/kaakkaawwaakkaak/.kkkkddddddkkkk./...kaaakkaaak.../....kaakkaak..../....kkkkkkkk....')];
    const MAGE = [spr('.......kk......./......kwwk....../.....kwwwwk...../....kwawwawk..../...kwwawwawwk.../kkkkkkkkkkkkkkkk/....kkkkkkkk..../....kwkkkkwk..../....kaaaaaak..../...kgkwwwwkgk.../..kggakwwkaggk../.kgggaakkaagggk./.kggggakkaggggk./kggggggkkggggggk/kaaaaaaaaaaaaaak/kkkkkkkkkkkkkkkk'), spr('.......kk......./......kwwk....../.....kwwwwk...../....kwawwawk..../...kwwawwawwk.../kkkkkkkkkkkkkkkk/....kkkkkkkk..../....kwkkkkwk..../....kaaaaaak..../...kgkwwwwkgk.../..kggakwwkaggk../.kgggaakkaagggk./.kggggakkaggggk./kggggggkkggggggk/.kaaaaaaaaaaaak./.kkkkkkkkkkkkkk.')];
    const SUM = [spr('.k............k./.kwk........kwk./..kakkkkkkkkak../...kddddddddk.../..kddkkkkkkddk../..kdkkkkkkkkdk../..kdkwwkkwwkdk../..kdkkkkkkkkdk../...kddddddddk.../..kadddaadddak../.kaddwdaadwddak./.wkdddwaawdddkw./..kddddddddddk../.kddddddddddddk./..kkkk....kkkk../..kk........kk..'), spr('.k............k./.kwk........kwk./..kakkkkkkkkak../...kddddddddk.../..kddkkkkkkddk../..kdkkkkkkkkdk../..kdkwwkkwwkdk../..kdkkkkkkkkdk../...kddddddddk.../..kadddaadddak../.kaddwdaadwddak./.wkdddwaawdddkw./..kddddddddddk../.kddddddddddddk./...kkkk..kkkk.../...kk......kk...')];
    const SKEL = spr('...kkkkkkkk.../..kwwwwwwwwk../.kwwwwwwwwwwk./.kwkkwwwwkkwk./.kwkkwkkwkkwk./.kwwwwkkwwwwk./..kwkwkkwkwk../...kkkkkkkk.../.kwkwwwwwwkwk./kwk.kkkkkk.kwk/...kwwwwwwk.../..kwk.kk.kwk../..kkk....kkk..'),
      GHOST = spr('....kkkkkk..../..kkaaaaaakk../.kaaaaaaaaaak./.kakkaaaakkak./kaakkaaaakkaak/kaaaaakkaaaaak/kaaaaaaaaaaaak/kaaaakkkkaaaak/kaaaaaaaaaaaak/kakaakaakaakak/k.k..k..k..k.k'),
      SPIDER = spr('k............k/.k...kkkk...k./k.k.kddddk.k.k/.k.kddddddk.k./..kdwddddwdk../kkkddddddddkkk/.kkdwkddkwdkk./k.kddddddddk.k/.k..kkkkkk..k./k............k');


    // ============ 3. RETRATOS DE LAS CLASES ============
    function face(cl) {
      const c = document.createElement('canvas');
      c.width = c.height = 40;
      const x = c.getContext('2d'),
        R2 = (col, a, b, w = 1, h = 1) => {
          x.fillStyle = col;
          x.fillRect(a, b, w, h)
        },
        E = (col, cx, cy, rx, ry) => {
          for (let y = -ry; y <= ry; y++) {
            const w = Math.round(rx * Math.sqrt(1 - y * y / (ry * ry + 1)));
            R2(col, cx - w, cy + y, w * 2, 1)
          }
        },
        both = (col, a, b, w = 1, h = 1) => {
          R2(col, a, b, w, h);
          R2(col, 40 - a - w, b, w, h)
        };
      R2('#111', 0, 0, 40, 40);
      const hood = cl == 'i';
      if (cl == 'k') {
        E('#777', 20, 19, 15, 17);
        E('#aaa', 17, 15, 9, 11);
        R2('#444', 19, 2, 2, 9)
      }
      if (hood) {
        E('#333', 20, 21, 17, 19);
        E('#4a4a4a', 17, 17, 12, 14);
        for (let k = 0; k < 6; k++) both('#ddd', 3 + k, 2 + k, 3, 2)
      }
      E(hood ? '#555' : '#999', 20, 23, 10, 12);
      E(hood ? '#777' : '#bbb', 18, 21, 7, 9);
      both('#333', 12, 17, 6, 2);
      both('#eee', 13, 20, 4, 2);
      both('#000', 15, 20, 2, 2);
      both('#666', 12, 22, 6, 1);
      R2('#777', 21, 20, 2, 7);
      R2('#ddd', 19, 21, 1, 5);
      R2('#555', 18, 27, 5, 1);
      R2('#222', 16, 30, 8, 2);
      R2('#ccc', 17, 30, 6, 1);
      if (cl == 'k') {
        both('#666', 7, 12, 4, 23);
        both('#ccc', 8, 13, 1, 20);
        R2('#888', 9, 11, 22, 4);
        R2('#ddd', 9, 11, 22, 1);
        for (let k = 10; k < 31; k += 5) R2('#222', k, 13);
        R2('#444', 25, 18, 1, 9);
        for (let k = 13; k < 27; k += 2) R2('#444', k, 32 + k % 3, 1, 2);
        E('#666', 20, 39, 16, 4)
      }
      if (cl == 'm') {
        E('#ddd', 20, 35, 10, 7);
        both('#eee', 10, 26, 4, 8);
        R2('#eee', 14, 28, 12, 2);
        R2('#222', 17, 31, 6, 1);
        for (let k = 13; k < 28; k += 3) R2('#999', k, 33, 1, 6);
        both('#fff', 11, 16, 7, 2);
        for (let k = 0; k < 13; k++) R2(k % 5 ? '#555' : '#777', 20 - k / 2 - 2 + (12 - k) / 3, k, k + 4, 1);
        E('#333', 20, 14, 17, 2);
        R2('#ccc', 20, 6, 2, 2)
      }
      if (hood) {
        both('#111', 11, 16, 8, 3);
        both('#fff', 14, 20, 2, 2);
        for (let k = 0; k < 5; k++) both('#444', 12 + k, 25 + k, 1, 2);
        R2('#111', 16, 29, 8, 3);
        both('#eee', 17, 29, 1, 2);
        R2('#222', 8, 35, 24, 5);
        R2('#bbb', 18, 35, 4, 4)
      }
      return c
    }
    // Paladín: sprite y farol (para cambiarlos, reemplaza estas imágenes)
    const carga = src => { const i = document.createElement('img'); i.src = src; return i };
    const PALADIN = carga('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAaCAYAAAC+aNwHAAAC1klEQVR4nJWUvW9cVRDFfzN3LRQh1kRukCB2E2x2w9qWQkrLSPwFyIgoBThEUcSXwW4QLQ2lFWTDUkI6YkRFQRNQSprYitfPa6ehQ4pwAUqwxHrnUOy+5314DeJWc9+9c+acM/OuccoyM+WxJDv13j8/uLsk0fnzDskEIy/hlaf/FaRUNQ4+lToPFA8/Eo7i4cdS91cNMvqvJXeXuysiZI7i7vn/BVCSMz4+rpmZGb1++bWhIH6aFDPTufFnGR0dJSLYaz/gypXLubkF0EkTEzr33ESxr1arSL37KSUmJ89jltjY2ECS+WnJsn4y3ZwVnU6HdnsfgIWFV3H3cmtyjZIw6x0Nxvk+BxwqAdDhZ2fpRuLJueeJ5My++QfuztatKoc/7mImziwfANgJE82MOHLOzNfgmQv45CdEBJMvTMFYnSdeniIijmUPYYC5EEcw9gbhjrtDCMYWQF6ScDLZTI9Xz0r35pS3EyjFhzfHilYOZyBHOiIe3yEe/VSYF49+oHtvjogoGJwAkIQlxxRwcBvs+DK/f1/eA5VhJtbWnqJtv1CZgxTHc6Df7vPX3TZv/fwK8G1vYgeT819ZEhMTE1SrVbDArVcnIqhfmOT2N98REXzw4fuDzqNWqyVJ2s62S+b1DSuMXF5eVqvV0tLSkiyvOuhBlmU0v/ycd95+jy+a6yQf6Z8GN268y4uNGl9/dYvFxUUMUKvVol6vY2a4OysrK0xPT3Pp0kXMUjE4ZkatViOllBfrTeLm5iZZlhUMVldX+61KpakbZJk/cQ7Q7Xax1KM44CgRgbtjZpiJer1Oe3+v3MbeoaHucbKZce3qVWZnpwsW7o7UZWvrfgnA+gna3t6m0WhgZqytrTE/P4+702w2SSkhievXr5HSCFNTU1QqFST1GizJGo2G+rrU3svY398nIlhfXy/egGF+DFvKsky7u7syM0ldSeq90Gba2dkpYoC/AYDKgMtwhaG9AAAAAElFTkSuQmCC'),
      FAROL = carga('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAcAAAAMCAYAAACulacQAAAAvElEQVR4nFWPPU7DUBCEv3lYoDRIFBEXoHLhG0ScgM6yr4VQzhRq0JP9kChocwFSJH5D4b+w1WhnZ2YHpgkheMaSFrwsuq6zJMf46esD27YkS/LsUkwqbJNzniPo+97FLG3blpTSElOWJUGS67qm/0oMYSSqqkLS+szpdWt/PPv37fF/JsDd7gm2FZvdQM7HMXt9aICHFzJeLIupB5f3H27v91wO39fd5aZpSKkDAuKGIZ+JMY6kbVb71fYPyrpWKs+fsXYAAAAASUVORK5CYII='),
      CARA_PALADIN = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAA0AAAAQCAYAAADNo/U5AAABm0lEQVR4nH2RwWpTYRCFv/MnoJVaBQsuRIsIXsVFBNdKa/EBpGLIRvAN3IkPoGvxDdx33a1KcCEUEbrRpBWqBRGNpLEqNjdzXNzkNjW0/2r+M3PmzJkRhzxJHsW2VeKHESLvwu4qgageW0QSEXEgx44v9rdHJuHB14d2v+3oPPG4+oTK4OUFS3JEWAmnCgYOJtyt33GtVvP5uTmnlCYKUxkUSTcadT68bxMRTM/McPbcGSTtG0uj7ktLtwFotzfIo4+ckESv1xtWBp82t7AtjQiSaLVa5HmQUsI2A0xVie2fPUY6n7c20cQ2ZBwgCWSwsE0CLO2NB/jP01PYYurmZa7e6zGIPu+en6ASwe/XH0kOph50AJSGnogIjsxnMHuJLMuQRCV7DKdrHL1xEVuF+n/bIznByToRgUNFeraBHUBgF06qxfmLj641EbcYYWl6AWTy1esQRtrzV4w3gHg7T+yslE1i5wXRfYW8C8n7lQp3xvTR9srYKnPoLiOn8VLS8Nrcf7PI3+Y67qyVhvmxDN/X+NXc4Mqz4yX+D62f05WFaG5LAAAAAElFTkSuQmCC';
    const MAGO = carga('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABoAAAAbCAYAAABiFp9rAAAEn0lEQVR4nJ1WbWyTVRR+zu1QfuAfIgmCRDSarVtLVJjd249N3IT5hSJqjCHGrV1LshmXgDOGEGP8YcQQA0QMZAyEkJhogqI4IAi6QUsNEhkviAqJiTEGY5AvB4Pe+/ij7W27dkM4f972fc89zznPfc65VzCOiQiL/5OU8fzHjTUeQCKRgNYaIoJAIICOjg4YY24KTFUCMcNpJBIJGGPgukMAgHQ6jd7eXgDg6DX/x2x2IkIRgR4+AJ7ZBs/MdQAAJ9yAuhqfXdDQ0IBYLHbDNJZUlBlOAn9/Cs/MdSApJCV14BBcdwgkQRKH0kls3rSlbP+uZ1X5HyRlwkSHWhGgrZSO48Dn80Ehg48W9sHcE0TnBx6ICMibYrHcRISOE+DOpT5mPqvitVMhXrv0FS/0t/DL7vt5vaqUUvZ7mRiKQT7v9mNF6AreOTgJXXvb4fk1BfXHCizdfhd2/Ftv/SqCeMDFL70A5MQzpryDwSAgBn6fH1oTogglCiKC+voAtNZ5X8RiMSilrPSVB+xZ5ODhuwEtt+CplYNlQFRKwXEcQCn46+qgtc7L2u6JSGEZSaxfvx5aa3R2doKkfPvqnYw0T4T+cwSfpCfh9MVbS6sINzUyFAox3NRIAMxJniNrZ/Dyh9OZo4Eja6YRACORUNZHFXwB4JflU2hOtpIjAzzYPaMitXZBY2MWdHj1dOqjYfL8dgvOn5/l8NppFBFGIhHmmLABj/fcTl7+mnSb+eOyqWMLRkQYCjuEEprDTcXZWjAILFAxSJVSTDwd5P7lc3jgjQZbpVUdh1qsM0nUen0ACcBAH5kLc67fJmLOfQF9ZB5IoqampqSfMsbIhh0pbDhxByIr03aCWCCZtbd4HGWfSuHqwVMQjgCXv7Pvzen3cfWQC6ixp9DZ4SulY4rHHmP22VzCpYgwHo1nxbBmKpnOCgQCmq3VBBTb29tLaMuH7OlZVuk9wKOP0Iz8wMxQASy/L7FYrOIexePxMhEAQJXKAo3GsKVpdz49vt2SB4lGoxARHD9xDDQCr9eLvr4+AEBbWxtOnjwB/yw/jDHY2LvJ0iQinN/6KHb17ynntbgHRIRdXV02846ODsbjcTqOwz1v+nl+dwsDQYfxeJZWpRRXrVpVUnVra2vlikSE+Yy6X+vk260ulm2/F8fdn5BKpQoUk1YQJBEKhVBbWwsAeO/53zF53q5cuEI8S2lukeQrWr1mHd6aFwFJJJNJOE4AogQe5cHr9ZcgGYN3D98GAEgmkyA0vDV1mGAy9uiodIQU+iiXwUNzZuP7wbPY2LvJZu+tqcN991UjMn8KOAGo81bD660GAKSSabiui/3f/AUnGMheBa53r8jzLCJsaspOhGg0ymg0yn/659pvF/pbGI22Ffxys+6ZhQvyyiyzqmKQJUuWwHVdaK0xMDCAQCBQ2BdmXR+Y/SAAAwXglZcX4+Ot20ADAQiwQu+MBsqBYXBw0HK8vOkiQo2/QZRg8uP7EA6HYYzB5Cf24czOZnhEsHmLPTpojAHGOONGW9l0UEqxmNJiGRefriLCBQuevPFLhFJqXM6hhC8+t4iiYPuv4tjJ2X9S0HYDbLQSHQAAAABJRU5ErkJggg=='),
      CARA_MAGO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAB/UlEQVR4nI2SvU/TURSGn/eWwb/AmKCbA4mGNE7aUj/i4GrCbmIRCDEx8WP0f0BMJNC6dFcTE4y7gdICYoBa4sdC2MUB+ZLffR1Kf1DF6J3OPbnnvud5zxH/cST5SEyMUen9X8UhBJfLZWq1GpIIITA5OQmAbYV/KZfLZer1OpJoNBoADA8PE3/UkOS/diDJpdIEc/NziAy2aTabVKtVAOLaXXzy1vEIklypVJieeUdMWrlGY5l6fR67JSrJ++v3OBZBErOzM0zcb1Luf05XiGSzF8jlcgBu83edeXq8+tTDrDfeXnHcfOP4OW+/kqce9TqXv+ijE4HfphBCsIkMDBSRROnBIqwtMfTyNivLKzzu2yFJAjefLB2itFUBSqVSiqBgFuYXSZIEuyWqYFabn4gxUq1WsS1J8vj4OAAjIyNIh02lhQe5wcFBAD6urhKITE9XIWRoc1mS832XLMm7Y6cNmCBvjXWnd0mW5Fxf3oVC3im7pHbC28+6Hb/0+8Bx+/trxw9XvTl6yvl83oVCIf2ow/1CoZAWETJH4tbjZPGaCeqYRsce9PT0IAkvXMcbL9IZJd+m2H9/GcU9sDl/rjf1p+uoYW2zthe+cqJr9GBlgJ0aYX+Xrdo6QiRJQiaTIUmSP/bIxWLRgPcq2RTh5+wNb42dtSQPDdzpYP8FpEUTe5ZJIoMAAAAASUVORK5CYII=';
    const INVOCADOR = carga('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABsAAAAZCAYAAADAHFVeAAAElUlEQVR4nJ2Wa2xUVRDHf+csbXkUCKk8FWg2S2uApbQlVUENBoFSMcoCJdp+8BUoWFDWWDZq7FaB0BJaMJSH6AcTViNVNgaIRBseUgJKKaiALyzEJkUsRY0V2929d/yw7O2+isT5svfMOTP/mTkz/7MQJ3MeniXxutuReXNn/6edjl5MneKUzo6r/weLjKGD//NMDNiLq8oJhIIAFC9ZdFsZzp9fJABz581mysTsW9rorKwsmTBhggCEbgLl5U2VH78/H31OlFKilBJtI8ah67F54QNBg/4DB9wyMLVkVpbsXjOedYec7G/8guVPP0nAhOUr3QpAKSWVa1bHGFVV1yEiCiAr2y5PLFrIuDEjaWtr55Fp8OomH5+duKoSwCIfBQV5Ur6sjEDwBsow2bR1O3lOJw57ZtIoI4ClxS6ZOfMBjhw5xqzZhdRvKKP5ZzMBKAYMwOtxC8C+Tw9SXraUHlP4ta2tz7KkZ2Rwx+BBbNuxi6LCuWEfG2qTAiWAAWRlO6TlvUIeXNFEKNCNa34RAGtragmZoJTCpoTXKtwAvLlxC4Zh9AkQLTpeMW5QF0tWvc9Eh90CqqquwwhfESKCIYo3ajZb63jJyXFK2/6l0up/RnLuvvPWXa2UktJil3g9blHKJqH6URJ6a7QAAkhwx3CJPhNt+3fzegk2Fop0bBPp9Ilc3SW/H3pOAPolAxMRHPZM1tbUEtgyAj3DgdzlRr2wEADbjEmEtn+NbYUfb0Vvp7bs80jq9cNU7k8ltfGipT/5ZRPTJ42UZGBSWuwKf5iKfvlj0bnHgeNWyWw5RxAzthIiotIDHfSb8RTr55QoOBDjdLJzoiTcmVK9d20qMM0gRucejM491p557QOMr/KtdeQ3rb8NpIv40gKc+/aCSgCLSVGBtLQjrRtRoV96HV+qRZ/tHYlIxkUVxwidaeDjAx/27TR4ujI+kqgGURLamiFm01SLsmTnGNE2xOtxJ9DXowVDpOfU4zItN5EnNUBKfpUKtqyN3lS+Bj9qwDBKFi9gW+AV9P1nERFEBF12hddfdhPQAyHuJi50Dmfd5maMYE9CUn0No3g94aG92HqZlKEjMHpuYHZ3hSPsn47Z3WVRmbemDszwIObmOaXnn24ufPdTgm8N4W6KzI3WWrweN2OzJ9PxVw8OeybjMwaSkpJiGaWlpeGwZ9L+xw0utl7GW7EapZRorSU3ZwrpaalJM7CYvWTxAgB+u3aN6QXTrKwiEk/Ikb1ofUS3e8/epFXTACKifA1+fA1+Pj98zDK8aZSU+R32THwN/piAIue1Tt7kMehKI88uLaf7eju+j/aChsKHZhJ+uiJTrAETpRQHG48CEKlK+pChnDv/DU0nTifthQQGeeftejSKFStf4s8rl2IyO/PDZT7x+/F6whR1sPEolWtWU1Vdx7335HNfbm6fQPFgUrLIRdqw0WigfssmSotdMSVUSqOieCACJCLqxMlmbEaSJyBKEor77s56du2sj6EtAG91LSNGjWbZ8uet5yVemk71nRUkdoxE65RGlALTALQKB2CGgxcRtNaYZvK/AMnkXyCv9iI86uINAAAAAElFTkSuQmCC'),
      CARA_INVOCADOR = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABYAAAARCAYAAADZsVyDAAACoklEQVR4nJ2TS0iUURTHf/d+k05TEWEvhImoNAgyszaBhfSwJiYiK10otArsQY+JbOg5RoHTYsoadGzTpgdZ2abEqEB6bCxEkCBlEDPo6RBRQczjOy2+/NLmC6SzudzDvb/zv/9zLowK3/p1wn9E+do1Wff06E3e1Cn/wyXx+SPFRYvHwG1w0aKFst63DgC/f+O4lFdWbROAZDrFgX17nRW7PRORVAaAis2+sYcMRCklSikB7KL9r19RUlIsAOl0CoCCggIpLCwUVb5ilpw9VM39l+D15jP07iM3bt+hv29AASil5NSRg2MK1YfPIyIKoPlSRHI0NF+5jn/tKo6t7qUm/AYFsHy+lj3BGI8fdlBWtpLOzqdcbW1TTtCRiA8M0t3by6G9uxBDkzPBQ7QlRldXtyVo5GAoGBCA9o4H7K7dyfC3H3xPJP7p72yvl1ytiMYus8m3wWI0RGyecrpkGIacOLwfgDPnImREISK4NByvCwDQdq8dV46bJ02llOzooL8vPoals7EgYvXn9LkLNhQgI4r68HkAKvwbWbRgHlX7rjNn0vcshiP4ZN0B4gODiAjJ5ul2PtU4m1R0FvXhRjvX/uILj7o/OL48K0LBgKCVZGLTxOwts0ctM9wmZk+ppC7OFJdGfvfFceazFP+eVTAFo/YLxpJORMTyeMZWjKXPcS3zIqYlsqayAie4E9heM13LMIdv/NknWskkWjHNFKbKvjM6XH8nRhoFoHveghH5Uyw9hDl0E+l+h4zP1b+eYVj+aQORlnzbY/NZsaSjeaKUklAwIDWVFeP32JKtSWoPJw8H0LXvbY91aQ9NyaNUb9+CmjiNa7fuwj/+QnZSKwnVWd84PjCIdk/G/GnNqXZPxsj1kPr6iQXz5gIQaog4cn4BlhkVybOcoSAAAAAASUVORK5CYII=';
    const FK = { toDataURL: () => CARA_PALADIN },
      FM = { toDataURL: () => CARA_MAGO },
      FI = { toDataURL: () => CARA_INVOCADOR };
    // Caras propias: sube estos archivos junto a index.html
    FK.archivo = 'cara-paladin.png';
    FM.archivo = 'cara-mago.png';
    FI.archivo = 'cara-invocador.png';
    const BAT = spr('k..............k/kk............kk/kpk...kkkk...kpk/kppk.kppppk.kppk/kpppkppppppkpppk/kppppwwppwwppppk/kpkppkkppkkppkpk/kk.kpppwwpppk.kk/k...kpwwwwpk...k/.....kkkkkk.....');
    const SLIME = spr('.....kkkkkk...../...kkggggggkk.../..kgwwggggwwgk../.kgwggggggggwgk./.kgggkkggkkgggk./kggggkwggwkggggk/kggggggggggggggk/kgggggkkkkgggggk/kagggggaagggggak/.kaaaaaaaaaaaak./..kkkkkkkkkkkk..');
    const BRUTE = spr('kk............kk/kwk..........kwk/kwwk.kkkkkk.kwwk/.kwwkrrrrrrkwwk./..kkrrrrrrrrkk../.krrkkrrrrkkrrk./.krrkwkrrkwkrrk./.krrrrrrrrrrrrk./.krkwkwkkwkwkrk./kkrkkkkkkkkkkrkk/krkrrrrrrrrrrkrk/kk.krrpppprrk.kk/...krrk..krrk.../..kkkk....kkkk..');
    const PET = document.createElement('canvas');
    PET.width = SLIME.width;
    PET.height = SLIME.height;
    {
      const x = PET.getContext('2d');
      x.drawImage(SLIME, 0, 0);
      x.globalCompositeOperation = 'multiply';
      x.fillStyle = '#ffb43a';
      x.fillRect(0, 0, PET.width, PET.height);
      x.globalCompositeOperation = 'destination-in';
      x.drawImage(SLIME, 0, 0)
    }
    let save = {
      best: 0
    };
    try {
      Object.assign(save, JSON.parse(localStorage.getItem('farol2')))
    } catch (e) {}
    let cofre, eb = [],
      lamps = [],
      pets = [],
      W, H, p, foes, shots, drops, fx, wave, left, state = 'menu',
      t = 0,
      shake = 0,
      joy = null,
      last = 0;


    // ============ 4. PANTALLA Y JOYSTICK ============
    function size() {
      W = cv.width = cv.clientWidth / 3 | 0;
      H = cv.height = cv.clientHeight / 3 | 0
    }
    addEventListener('resize', size);
    size();
    cv.onpointerdown = e => {
      cv.setPointerCapture(e.pointerId);
      if (!joy) joy = {
        id: e.pointerId,
        x: e.offsetX / 3,
        y: e.offsetY / 3,
        dx: 0,
        dy: 0
      }
    };
    cv.onpointermove = e => {
      if (joy && e.pointerId == joy.id) {
        let a = e.offsetX / 3 - joy.x,
          b = e.offsetY / 3 - joy.y,
          d = Math.max(Math.hypot(a, b), 24);
        joy.dx = a / d;
        joy.dy = b / d
      }
    };
    cv.onpointerup = cv.onpointercancel = e => {
      if (joy && e.pointerId == joy.id) joy = null
    };


    // ============ 5. MENÚS Y GUARDADO ============
    function menu(title, text, list) {
      M.hidden = false;
      M.innerHTML = `<h2>${title}</h2><p>${text}</p>`;
      for (const [l, fn, off, face] of list) {
        if (!fn) {
          M.insertAdjacentHTML('beforeend', `<h3>${l}</h3>`);
          continue
        }
        if (face) M.insertAdjacentHTML('beforeend', `<img alt="" src="${face.archivo}" onerror="this.onerror=null;this.src='${face.toDataURL()}'" style="width:120px;height:120px;object-fit:contain;image-rendering:pixelated;margin-top:8px">`);
        const b = document.createElement('button');
        b.textContent = l;
        if (l == 'Siguiente oleada' || l == 'Salir') b.className = 'go';
        b.disabled = !!off;
        b.onclick = fn;
        M.append(b)
      }
    }


    // ============ 6. CLASES Y PODERES ============
    function lab(c, t) {
      const v = load(c);
      return v ? `${t} (continuar: oleada ${v.wave})` : t
    }

    function pick() {
      menu('Elige tu clase', '', [
        [lab('k', 'Paladín: golpea con el farol'), () => start('k'), 0, FK],
        [lab('m', 'Mago: lanza orbes de luz'), () => start('m'), 0, FM],
        [lab('i', 'Invocador: sus bichos pelean'), () => start('i'), 0, FI],
        ['Reiniciar todas las clases', () => menu('¿Reiniciar todo?', 'Se borra el progreso de las tres clases.', [
          ['Sí, borrar', () => {
            for (const c of 'kmi') try {
              localStorage.removeItem('dl_' + c)
            } catch (e) {}
            pick()
          }],
          ['Cancelar', pick]
        ])],
        ['Volver', title]
      ])
    }
    const load = cl => {
      try {
        return JSON.parse(localStorage.getItem('dl_' + cl))
      } catch (e) {
        return null
      }
    };
    const keep = w => {
      try {
        localStorage.setItem('dl_' + p.cl, JSON.stringify({
          p,
          wave: w
        }))
      } catch (e) {}
    };
    const EMB = '<svg viewBox="0 0 48 49" width="210" shape-rendering="crispEdges" aria-label="Farol oscuro"><path fill="#777" d="M2 2h2v4h-2zM3 6h3v3h-3zM5 9h4v3h-4zM8 11h4v2h-4zM11 13h3v2h-3zM4 1h1v2h-1zM9 16h4v2h-4zM7 18h3v3h-3zM5 21h3v4h-3zM4 25h3v6h-3zM5 31h3v4h-3zM7 35h3v3h-3zM10 38h4v2h-4zM14 40h5v2h-5zM19 42h3v2h-3zM0 27h4v2h-4zM1 37h5v1h-5zM4 36h1v4h-1zM22 44h2v4h-2zM44 2h2v4h-2zM42 6h3v3h-3zM39 9h4v3h-4zM36 11h4v2h-4zM34 13h3v2h-3zM43 1h1v2h-1zM35 16h4v2h-4zM38 18h3v3h-3zM40 21h3v4h-3zM41 25h3v6h-3zM40 31h3v4h-3zM38 35h3v3h-3zM34 38h4v2h-4zM29 40h5v2h-5zM26 42h3v2h-3zM44 27h4v2h-4zM42 37h5v1h-5zM43 36h1v4h-1zM24 44h2v4h-2z"/><path fill="#444" d="M18 18h5v16h-5zM19 34h5v3h-5zM25 18h5v16h-5zM24 34h5v3h-5z"/><path fill="#ccc" d="M22 7h2v2h-2zM21 9h3v2h-3zM19 11h5v2h-5zM17 13h7v2h-7zM14 15h10v3h-10zM16 18h2v16h-2zM17 34h2v3h-2zM17 37h7v3h-7zM23 18h1v16h-1zM24 7h2v2h-2zM24 9h3v2h-3zM24 11h5v2h-5zM24 13h7v2h-7zM24 15h10v3h-10zM30 18h2v16h-2zM29 34h2v3h-2zM24 37h7v3h-7zM24 18h1v16h-1z"/><path fill="#e8501a" d="M23 23h2v2h-2zM21 25h6v3h-6zM20 28h8v5h-8zM21 33h6v2h-6z"/><path fill="#ffb43a" d="M23 26h2v3h-2zM22 29h4v5h-4z"/><path fill="#fff0b0" d="M23 30h2v3h-2z"/></svg>';

    function bye() {
      menu('Hasta pronto', 'Ya puedes cerrar la pestaña. Tu progreso queda guardado.', [
        ['Volver', title]
      ])
    }

    function title() {
      state = 'menu';
      joy = null;
      hb.hidden = true;
      menu('<span style="display:block;margin-top:8vh;font:900 52px/1.05 Georgia,serif;letter-spacing:4px;color:#fff;text-shadow:0 0 18px #ffb43a,0 4px 0 #000">DARK<br>LANTERN</span>', save.best ? `${EMB}<br>Récord: oleada ${save.best}` : EMB, [
        ['Jugar', pick],
        ['Salir', bye]
      ])
    }

    function start(cl) {
      const v = load(cl);
      if (v && v.p) {
        p = v.p;
        p.s = p.s || {};
        wave = v.wave;
        return begin()
      }
      p = {
        cl,
        has: {},
        s: {},
        n: cl == 'i' ? 2 : 1,
        x: S / 2,
        y: S / 2,
        hp: 20,
        max: 20,
        dmg: 4,
        rate: .6,
        spd: 65,
        reach: 28,
        arc: 1.2,
        ang: 0,
        swing: 0,
        reg: 0,
        mag: 30,
        gold: 0,
        cd: 0,
        inv: 0,
        face: 1
      };
      wave = 1;
      begin()
    }


    // ============ 7. INICIO DE CADA OLEADA ============
    function begin() {
      keep(wave);
      hb.hidden = false;
      M.hidden = true;
      state = 'play';
      foes = [];
      shots = [];
      eb = [];
      pets = [];
      drops = [];
      fx = [];
      left = wave % CONFIG.cadaMegaJefe ? 20 + wave * 2 : 1;
      cofre = R() < CONFIG.probCofre ? {
        x: 30 + R() * (S - 60),
        y: 40 + R() * (S - 70),
        cerca: 0
      } : null;
      joy = null;
      p.hp = p.max;
      p.x = p.y = S / 2;
      p.sp = 0;
      p.vx = p.vy = 0;
      p.swing = 0;
      lamps = [...Array(10)].map(() => ({
        x: 30 + R() * (S - 60),
        y: 40 + R() * (S - 70),
        on: 0,
        used: 0
      }));
      for (let i = 0; i < 4; i++) drops.push({
        x: 30 + R() * (S - 60),
        y: 40 + R() * (S - 70),
        v: 8,
        ch: 1
      })
    }
    // Habilidades especiales que todavía no tienes
    const pendientes = () => SKILLS.filter(k => !p.has[k[0]] && (!k[2] || [...k[2]].some(HAS)));
    const decir = txt => fx.push({ x: p.x - 30, y: p.y - 18, vx: 0, vy: -12, t: 1.8, n: txt });

    function tocarCofre() {
      if (!cofre) return;
      const cerca = Math.hypot(p.x - cofre.x, p.y - cofre.y) < 14;
      if (cerca && !cofre.cerca) {
        const precio = CONFIG.precioCofre + wave;
        if (p.gold < precio) decir(`Necesitas ${precio} monedas`);
        else {
          p.gold -= precio;
          burst(cofre.x, cofre.y, '#ffb43a');
          cofre = null;
          elegirDelCofre();
          return;
        }
      }
      cofre.cerca = cerca;
    }

    // El cofre ofrece 3 mejoras al azar y eliges solo una
    function elegirDelCofre() {
      const mezclar = l => l.sort(() => R() - .5);
      const especiales = mezclar(pendientes()).map(k => [`★ ${k[1]}`, () => {
        p.has[k[0]] = 1;
        p[k[0]] = 1;
        p.nt = 0
      }]);
      // si ya quedan pocas especiales, completa con aumentos comunes
      const comunes = mezclar(ITEMS.filter(i => i[0] != 'Poder de clase')).map(i => [i[0], () => i[1](p)]);
      state = 'menu';
      joy = null;
      hb.hidden = true;
      menu('Cofre de luz', 'Elige una sola mejora', [...especiales, ...comunes].slice(0, 3).map(([nombre, dar]) => [nombre, () => {
        dar();
        M.hidden = true;
        hb.hidden = false;
        state = 'play'
      }]));
    }
    const HAS = c => p.cl == c || p.sec == c,
      blocked = () => {
        if (p.ward && !(p.wt > 0)) {
          p.wt = 8;
          return true
        }
        return false
      };

    // ============ 8. TIENDA: mejoras, habilidades y precios ============
    const SKILLS = [
      ['lance', 'Lanza de luz: atacas de lejos', 'k'],
      ['bolt', 'Rayo celestial al enemigo lejano', 'k'],
      ['repel', 'Destello: empuja a los que te rodean', 'mi'],
      ['ward', 'Escudo de luz: bloquea un golpe cada 8 s', 'mi'],
      ['eye', 'Ojo del farol: ves la vida enemiga'],
      ['nova', 'Nova de luz: estalla cada 5 s'],
      ['life', 'Segunda vida (una vez)'],
      ['vamp', 'Sed de luz: curas al vencer']
    ];
    const ITEMS = [
      ['Daño +2', p => p.dmg += 2],
      ['Golpe más rápido', p => p.rate *= .82],
      ['Poder de clase', p => {
        p.reach += 6;
        p.arc += .4;
        p.n++
      }, 2],
      ['Vida máxima +6', p => p.max += 6],
      ['Botas veloces', p => p.spd += 9],
      ['Regeneración', p => p.reg += .4],
      ['Imán de monedas', p => p.mag += 20],
      ['Golpe crítico +12%', p => p.crit = (p.crit || 0) + .12],
      ['Llama: quema a los golpeados', p => p.burn = (p.burn || 0) + 1.5],
      ['Escarcha: frena enemigos', p => p.ice = Math.min(.6, (p.ice || 0) + .2)],
      ['Armadura: menos daño', p => p.def = Math.min(.6, (p.def || 0) + .12)],
      ['Arma templada: daño +25%', p => p.dmg *= 1.25, 2]
    ];

    function shop(list) {
      list = list || [...ITEMS].sort(() => R() - .5).slice(0, 3);
      keep(wave + 1);
      hb.hidden = true;
      const titulo = wave % 5 ? `Oleada ${wave} superada` : `Jefe vencido. Te espera: ${ZN[wave/5%4]}`;
      const seguir = () => menu(titulo, `Tienes ${p.gold} monedas`, [
        ['Siguiente oleada', () => {
          wave++;
          begin()
        }],
        ['Volver al inicio', title]
      ]);
      menu(titulo, `Tienes ${p.gold} monedas`, [
        ['Elige 1 aumento'], ...list.map(i => [i[0] == 'Poder de clase' ? {
          k: 'Farol más largo y amplio',
          m: 'Un orbe extra',
          i: 'Un bicho extra'
        } [p.cl] : i[0], () => {
          i[1](p);
          keep(wave + 1);
          seguir()
        }]),
        [`Cambiar ofertas (${3+wave} monedas)`, () => {
          p.gold -= 3 + wave;
          shop()
        }, p.gold < 3 + wave],
        ['Volver al inicio', title]
      ])
    }


    // ============ 9. ENEMIGOS ============
    function spawn() {
      const a = R() * 7,
        q = Math.max(W, H) * .6,
        x = Math.max(0, Math.min(S, p.x + Math.cos(a) * q)),
        y = Math.max(0, Math.min(S, p.y + Math.sin(a) * q));
      const mega = wave % CONFIG.cadaMegaJefe == 0,
        boss = (wave % 5 == 0 || mega) && left == 1,
        pool = [0, 1, 1];
      if (wave > 2) pool.push(2);
      if (wave > 3) pool.push(3);
      if (wave > 5) pool.push(4);
      if (wave > 7) pool.push(5);
      const bt = boss ? (wave / 5 - 1) % 4 : undefined,
        k = boss ? [2, 3, 5, 4][bt] : wave < 2 ? 0 : pool[R() * pool.length | 0];
      const hp = [3, 6, 18, 8, 7, 10][k] * (1 + wave * .3 + wave * wave * .025) * (boss ? mega ? CONFIG.vidaMegaJefe : CONFIG.vidaJefe : 1);
      foes.push({
        x,
        y,
        hp,
        max: hp,
        bt,
        cool: 3,
        k,
        s: boss ? mega ? 5 : 3 : 1,
        mega: boss && mega,
        v: [42, 24, 18, 22, 34, 26][k] + wave,
        hit: 0,
        sh: 2
      })
    }

    function burst(x, y, c) {
      for (let i = 0; i < 7; i++) fx.push({
        x,
        y,
        vx: R() * 80 - 40,
        vy: R() * 80 - 40,
        t: .4,
        c
      })
    }
    const CS = {
      k: [
        [
          ['spin', 'Torbellino: golpeas en círculo'],
          ['leech', 'Acero sediento: curas al golpear'],
          ['guard', 'Juramento: menos daño']
        ],
        [
          ['wave', 'Onda de luz al golpear'],
          ['stun', 'Mazazo: aturde'],
          ['exec', 'Verdugo: remata heridos']
        ]
      ],
      m: [
        [
          ['pierce', 'Orbes perforantes'],
          ['boom', 'Orbes explosivos'],
          ['home', 'Orbes buscadores']
        ],
        [
          ['orb', 'Orbes guardianes giratorios'],
          ['haste', 'Canalización: lanzas más rápido'],
          ['chain', 'Cadena de luz entre enemigos']
        ]
      ],
      i: [
        [
          ['more', 'Enjambre: +2 bichos'],
          ['blast', 'Mordida explosiva'],
          ['swift', 'Patas veloces']
        ],
        [
          ['giant', 'Bicho gigante'],
          ['nurse', 'Bichos curanderos'],
          ['web', 'Baba: frenan enemigos']
        ]
      ]
    };
    const NAME = {
      k: 'Paladín',
      m: 'Mago',
      i: 'Invocador'
    };

    function branch() {
      if (wave % CONFIG.cadaMegaJefe || p.sec) return shop();
      menu('Segunda rama', 'Elige una. La otra quedará cerrada.', [...'kmi'].filter(c => c != p.cl).map(c => [NAME[c], () => {
        p.sec = c;
        if (c == 'i') p.n = Math.max(p.n, 2);
        shop()
      }, 0, {
        k: FK,
        m: FM,
        i: FI
      } [c]]))
    }

    function special() {
      hb.hidden = true;
      const tier = (wave / 5 - 1) % 2,
        list = [];
      for (const c of [p.cl, p.sec])
        if (c) {
          list.push([NAME[c]]);
          for (const [k, n] of CS[c][tier]) list.push([p.s[k] ? `${n} (nivel ${p.s[k]+1})` : n, () => {
            p.s[k] = (p.s[k] || 0) + 1;
            if (k == 'guard') p.def = Math.min(.7, (p.def || 0) + .2);
            if (k == 'haste') p.rate *= .75;
            if (k == 'more') p.n += 2;
            branch()
          }])
        } menu('Jefe vencido', 'Elige un poder', list)
    }
    const area = (x, y, r, n, skip) => {
      for (const f of foes)
        if (f != skip && f.hp > 0 && Math.hypot(f.x - x, f.y - y) < r) hurt(f, n)
    };

    function hurt(f, n) {
      if (p.s.exec && f.s == 1 && f.hp < f.max * (.15 + .1 * p.s.exec)) n = f.hp;
      if (R() < (p.crit || 0)) n *= 2;
      f.fire = p.burn ? 3 : 0;
      f.cold = p.ice ? 2 : 0;
      f.hp -= n;
      f.hit = .1;
      fx.push({
        x: f.x,
        y: f.y - 6,
        vx: 0,
        vy: -25,
        t: .5,
        n: Math.round(n)
      });
      if (f.hp <= 0 && !f.dead) {
        f.dead = 1;
        burst(f.x, f.y, '#bbb');
        if (p.vamp) p.hp = Math.min(p.max, p.hp + .5);
        drops.push({
          x: f.x,
          y: f.y,
          v: f.s > 1 ? 15 : f.k == 2 ? 2 : R() < .45 ? 1 : 0
        })
      }
    }
    // Cada jefe devuelve cuánto se mueve en este instante (1 = normal)

    // ============ 10. JEFES ============
    function boss(f, d, ux, uy, dist) {
      f.cool -= d;
      if (f.mega) { // el mega jefe cambia de ataque cada 8 segundos
        f.ph = (f.ph || 0) + d;
        const nuevo = (f.ph / 8 | 0) % 4;
        if (nuevo != f.bt) {
          f.bt = nuevo;
          f.cool = 3;
          f.warn = 0
        }
      }
      const shoot = (a, v) => eb.push({
        x: f.x,
        y: f.y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        t: 3
      });
      if (f.bt == 0) { // embestida: avisa, se queda quieto y sale disparado
        if (f.cool <= 0) {
          f.cool = 4;
          f.ux = ux;
          f.uy = uy
        }
        if (f.cool > 3.3) {
          f.ux = ux;
          f.uy = uy;
          f.warn = 1;
          return 0
        }
        f.warn = 0;
        if (f.cool > 2.6) {
          f.x += f.ux * 220 * d;
          f.y += f.uy * 220 * d;
          return 0
        }
        return 1
      }
      if (f.bt == 1) { // anillo de disparos
        f.warn = f.cool < .7;
        if (f.cool <= 0) {
          f.cool = 3;
          for (let i = 0; i < 12; i++) shoot(i * .524 + t, 70)
        }
        return dist < 80 ? 0 : 1
      }
      if (f.bt == 2) { // llama crías
        f.warn = f.cool < .7;
        if (f.cool <= 0) {
          f.cool = 5;
          for (let i = 0; i < 4; i++) {
            const hp = f.mega ? 4 : 6 + wave;
            foes.push({
              x: f.x + i * 10 - 15,
              y: f.y + 12,
              hp,
              max: hp,
              k: 5,
              s: 1,
              v: 40,
              hit: 0,
              sh: 2,
              cool: 0
            })
          }
        }
        return 1
      }
      // espectro: marca un lugar y aparece ahí
      if (f.cool <= 0) {
        f.cool = 4;
        f.x = f.tx;
        f.y = f.ty;
        for (let i = 0; i < 8; i++) shoot(i * .785, 60)
      }
      if (f.cool < 1.2) {
        if (!f.warn) {
          f.tx = p.x;
          f.ty = p.y
        }
        f.warn = 1;
        return 0
      }
      f.warn = 0;
      return 1
    }


    // ============ 11. LÓGICA DEL JUEGO (movimiento y ataques) ============
    function update(d) {
      tocarCofre();
      t += d;
      for (const l of lamps) {
        if (!l.used && Math.hypot(p.x - l.x, p.y - l.y) < 14) {
          l.used = 1;
          l.on = CONFIG.duracionFarol;
          l.tick = 0
        }
        if (l.on > 0) {
          l.on -= d;
          l.tick -= d;
          if (l.tick <= 0) {
            l.tick = .6;
            for (const f of foes)
              if (Math.hypot(f.x - l.x, f.y - l.y) < 48) hurt(f, 3 + wave)
          }
        }
      }
      const every = (k, sec) => {
        p[k + 't'] = (p[k + 't'] || 0) - d;
        if (p[k + 't'] > 0) return false;
        p[k + 't'] = sec;
        return true
      };
      if (p.lance && every('lance', 1.3)) {
        const f = foes.find(f => {
          const h = Math.hypot(f.x - p.x, f.y - p.y);
          return h > 45 && h < 160
        });
        if (f) {
          const a = Math.atan2(f.y - p.y, f.x - p.x);
          shots.push({
            x: p.x,
            y: p.y,
            vx: Math.cos(a) * 190,
            vy: Math.sin(a) * 190,
            t: 1
          })
        }
      }
      if (p.bolt && every('bolt', 2.5)) {
        const f = foes.filter(f => Math.hypot(f.x - p.x, f.y - p.y) < 170).sort((a, b) => Math.hypot(b.x - p.x, b.y - p.y) - Math.hypot(a.x - p.x, a.y - p.y))[0];
        if (f) {
          hurt(f, p.dmg * 3);
          for (let y = 0; y < 60; y += 5) fx.push({
            x: f.x + R() * 4 - 2,
            y: f.y - y,
            vx: 0,
            vy: 0,
            t: .2,
            c: '#ffb43a'
          })
        }
      }
      if (p.repel && foes.some(f => Math.hypot(f.x - p.x, f.y - p.y) < 28) && !(p.repelt > 0)) {
        p.repelt = 4;
        burst(p.x, p.y, '#fff0b0');
        for (const f of foes) {
          const a = f.x - p.x,
            b = f.y - p.y,
            h = Math.hypot(a, b) || 1;
          if (h < 55) {
            f.x += a / h * 45;
            f.y += b / h * 45;
            hurt(f, p.dmg)
          }
        }
      }
      p.repelt -= p.repel && p.repelt > 0 ? d : 0;
      if (p.nova) {
        p.nt -= d;
        if (p.nt <= 0) {
          p.nt = 5;
          burst(p.x, p.y, '#ffb43a');
          for (const f of foes)
            if (Math.hypot(f.x - p.x, f.y - p.y) < 70) hurt(f, p.dmg * 2)
        }
      }
      shake = Math.max(0, shake - d * 15);
      p.inv -= d;
      p.cd -= d;
      p.hp = Math.min(p.max, p.hp + p.reg * d);
      let jx = joy ? joy.dx : 0,
        jy = joy ? joy.dy : 0;
      if (Math.hypot(jx, jy) < CONFIG.zonaMuerta) jx = jy = 0;
      const sm = 1 - Math.exp(-CONFIG.suavidad * d);
      p.vx = (p.vx || 0) + (jx * p.spd - (p.vx || 0)) * sm;
      p.vy = (p.vy || 0) + (jy * p.spd - (p.vy || 0)) * sm;
      p.moving = Math.hypot(p.vx, p.vy) > 8;
      if (Math.abs(p.vx) > 8) p.face = Math.sign(p.vx);
      p.x = Math.max(8, Math.min(S - 8, p.x + p.vx * d));
      p.y = Math.max(8, Math.min(S - 8, p.y + p.vy * d));
      p.swing -= d;
      p.kc -= d;
      p.wt -= d;
      p.sp -= d;
      if (left && p.sp <= 0) {
        spawn();
        left--;
        p.sp = Math.max(.2, 1 - wave * .06)
      }
      let near, nd = 130;
      for (const f of foes) {
        const a = p.x - f.x,
          b = p.y - f.y,
          h = Math.hypot(a, b) || 1;
        f.cold -= d;
        f.stun -= d;
        const sl = f.stun > 0 ? 0 : f.cold > 0 ? 1 - (p.ice || .4) : 1;
        let mv = f.bt !== undefined ? boss(f, d, a / h, b / h, h) : f.k == 5 ? (t % 2 < .4 ? 3.5 : .6) : 1;
        if (f.bt === undefined && f.k == 3 && h < 80) {
          mv = 0;
          f.sh -= d;
          if (f.sh <= 0) {
            f.sh = 2.5;
            eb.push({
              x: f.x,
              y: f.y,
              vx: a / h * 75,
              vy: b / h * 75,
              t: 2
            })
          }
        }
        const wb = f.k == 4 && f.bt === undefined ? Math.sin(t * 5 + f.v) * 30 : 0;
        f.x += (a / h * f.v * mv - b / h * wb) * sl * d;
        f.y += (b / h * f.v * mv + a / h * wb) * sl * d;
        if (f.fire > 0) {
          f.fire -= d;
          f.hp -= p.burn * d;
          if (f.hp <= 0 && !f.dead) {
            f.dead = 1;
            burst(f.x, f.y, '#ffb43a');
            drops.push({
              x: f.x,
              y: f.y,
              v: f.s > 1 ? 15 : f.k == 2 ? 2 : R() < .45 ? 1 : 0
            })
          }
        }
        f.hit -= d;
        if (h < nd) {
          nd = h;
          near = f
        }
        if (h < 6 + f.s * 3 && p.inv <= 0) {
          p.hp -= blocked() ? 0 : ((f.k == 2 ? 4 : 2) + wave / 3) * (1 - (p.def || 0));
          p.inv = .7;
          shake = 4;
          burst(p.x, p.y, '#fff')
        }
      }
      if (HAS('m') && near && nd < CONFIG.rangoMago && p.cd <= 0) {
        p.cd = p.rate * 1.3;
        const a = Math.atan2(near.y - p.y, near.x - p.x);
        for (let i = 0; i < p.n; i++) {
          const q = a + (i - (p.n - 1) / 2) * .22;
          shots.push({
            x: p.x,
            y: p.y,
            vx: Math.cos(q) * 150,
            vy: Math.sin(q) * 150,
            t: CONFIG.rangoMago / 150
          })
        }
      }
      for (const o of shots) {
        o.x += o.vx * d;
        o.y += o.vy * d;
        o.t -= d;
        if (p.s.home) {
          const q = foes.find(f => Math.hypot(f.x - o.x, f.y - o.y) < 60 && f != o.last);
          if (q) {
            const h = Math.hypot(q.x - o.x, q.y - o.y) || 1,
              w = d * 4 * p.s.home;
            o.vx += ((q.x - o.x) / h * 150 - o.vx) * w;
            o.vy += ((q.y - o.y) / h * 150 - o.vy) * w
          }
        }
        const f = foes.find(f => f != o.last && f.hp > 0 && Math.hypot(f.x - o.x, f.y - o.y) < 6 * f.s);
        if (f) {
          hurt(f, p.dmg);
          if (p.s.boom) {
            area(f.x, f.y, 20 + 5 * p.s.boom, p.dmg * .5, f);
            burst(f.x, f.y, '#ffb43a')
          }
          if (p.s.chain) {
            const q = foes.filter(e => e != f && e.hp > 0 && Math.hypot(e.x - f.x, e.y - f.y) < 55).slice(0, p.s.chain);
            for (const e of q) {
              hurt(e, p.dmg * .6);
              burst(e.x, e.y, '#fff0b0')
            }
          }
          o.last = f;
          o.pc = (o.pc || 0) + 1;
          if (o.pc > (p.s.pierce || 0) * 2) o.t = 0
        }
      }
      if (p.s.orb) {
        p.ot = (p.ot || 0) - d;
        if (p.ot <= 0) {
          p.ot = .35;
          for (let i = 0; i < 1 + p.s.orb; i++) {
            const a = t * 3 + i * 6.28 / (1 + p.s.orb);
            area(p.x + Math.cos(a) * 26, p.y + Math.sin(a) * 26, 11, p.dmg * .6)
          }
        }
      }
      for (const o of eb) {
        o.x += o.vx * d;
        o.y += o.vy * d;
        o.t -= d;
        if (Math.hypot(o.x - p.x, o.y - p.y) < 7) {
          o.t = 0;
          if (p.inv <= 0) {
            p.hp -= blocked() ? 0 : (2 + wave / 4) * (1 - (p.def || 0));
            p.inv = .7;
            shake = 4
          }
        }
      }
      eb = eb.filter(o => o.t > 0);
      shots = shots.filter(o => o.t > 0);
      if (HAS('i')) {
        while (pets.length < p.n) pets.push({
          x: p.x,
          y: p.y,
          cd: 0
        });
        pets.forEach((m, i) => {
          let e, md = 110;
          for (const f of foes) {
            const h = Math.hypot(f.x - m.x, f.y - m.y);
            if (f.hp > 0 && h < md && Math.hypot(f.x - p.x, f.y - p.y) < CONFIG.rangoInvocador) {
              md = h;
              e = f
            }
          }
          const tx = e ? e.x : p.x + Math.cos(t * 2 + i * 2.4) * 22,
            ty = e ? e.y : p.y + Math.sin(t * 2 + i * 2.4) * 22,
            a = tx - m.x,
            b = ty - m.y,
            h = Math.hypot(a, b) || 1,
            v = Math.min(h, 80 * (1 + .4 * (p.s.swift || 0)) * d);
          m.x += a / h * v;
          m.y += b / h * v;
          m.cd -= d;
          if (e && md < 6 * e.s + 3 && m.cd <= 0) {
            const big = p.s.giant && i == 0;
            hurt(e, p.dmg * (big ? 1 + p.s.giant : .6));
            if (p.s.blast) area(e.x, e.y, 18 + 4 * p.s.blast, p.dmg * .4, e);
            if (p.s.nurse) p.hp = Math.min(p.max, p.hp + .4 * p.s.nurse);
            if (p.s.web) e.cold = 1.5;
            m.cd = p.rate
          }
        })
      }
      if (HAS('k') && near && !(p.kc > 0) && nd < p.reach + f0(near)) {
        p.kc = p.rate;
        p.swing = .18;
        p.ang = Math.atan2(near.y - p.y, near.x - p.x);
        if (p.s.wave) shots.push({
          x: p.x,
          y: p.y,
          vx: Math.cos(p.ang) * 150,
          vy: Math.sin(p.ang) * 150,
          t: .3 + .15 * p.s.wave
        });
        for (const f of foes) {
          const a = Math.atan2(f.y - p.y, f.x - p.x) - p.ang;
          if (Math.hypot(f.x - p.x, f.y - p.y) < p.reach + f0(f) && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < (p.s.spin ? 3.2 : p.arc)) {
            if (p.s.leech) p.hp = Math.min(p.max, p.hp + .3 * p.s.leech);
            if (p.s.stun) f.stun = .3 + .2 * p.s.stun;
            hurt(f, p.dmg);
            f.x += Math.cos(p.ang) * 6;
            f.y += Math.sin(p.ang) * 6
          }
        }
      }
      for (const c of drops) {
        const a = p.x - c.x,
          b = p.y - c.y,
          h = Math.hypot(a, b) || 1;
        if (!c.ch && h < p.mag) {
          c.x += a / h * 140 * d;
          c.y += b / h * 140 * d
        }
        if (h < 10) {
          p.gold += c.v;
          c.got = 1
        }
      }
      for (const e of fx) {
        e.x += e.vx * d;
        e.y += e.vy * d;
        e.t -= d
      }
      foes = foes.filter(f => f.hp > 0);
      drops = drops.filter(c => !c.got);
      fx = fx.filter(e => e.t > 0);
      if (p.hp <= 0 && p.life) {
        p.life = 0;
        p.hp = p.max / 2;
        p.inv = 2;
        burst(p.x, p.y, '#fff')
      }
      if (p.hp <= 0) {
        state = 'menu';
        hb.hidden = true;
        try {
          localStorage.removeItem('dl_' + p.cl)
        } catch (e) {}
        save.best = Math.max(save.best, wave);
        try {
          localStorage.setItem('farol2', JSON.stringify(save))
        } catch (e) {}
        menu('Has caído', `Oleada ${wave}. Récord: ${save.best}`, [
          ['Jugar otra vez', pick]
        ])
      } else if (!left && !foes.length) {
        state = 'menu';
        p.gold += drops.reduce((a, c) => a + (c.ch ? 0 : c.v), 0);
        joy = null;
        wave % 5 && wave % CONFIG.cadaMegaJefe ? shop() : special()
      }
    }

    function f0(f) {
      return f.s * 4
    }
    const zone = () => ((wave - 1) / 5 | 0) % 4,
      ZN = ['La cripta', 'El cementerio', 'El bosque negro', 'Las cumbres heladas'];


    // ============ 12. DIBUJO EN PANTALLA ============
    function put(im, x, y, s = 1, flip = 1, sq = 0) {
      g.save();
      g.translate(Math.round(x), Math.round(y));
      g.scale(flip * s, s * (1 + sq));
      g.drawImage(im, -im.width / 2 | 0, -im.height / 2 | 0);
      g.restore()
    }

    function draw() {
      g.imageSmoothingEnabled = false;
      g.fillStyle = '#000';
      g.fillRect(0, 0, W, H);
      if (!p) return;
      g.save();
      if (!matchMedia('(prefers-reduced-motion:reduce)').matches) g.translate(Math.round((R() - .5) * shake * .4), Math.round((R() - .5) * shake * .4)); // sacudida leve al recibir daño
      g.save();
      g.translate(-Math.round(Math.max(0, Math.min(S - W, p.x - W / 2))), -Math.round(Math.max(0, Math.min(S - H, p.y - H / 2))));
      const z = zone();
      g.fillStyle = ['#181818', '#141414', '#0c0c0c', '#3a3a3a'][z];
      g.fillRect(0, 0, S, S);
      for (let i = 0; i < 260; i++) {
        const x = i * 137 % S,
          y = i * i * 53 % S;
        if (i % 6) {
          g.fillStyle = z == 3 ? '#777' : '#333';
          g.fillRect(x, y, z == 2 ? 1 : 3, z == 2 ? 4 : 1)
        } else if (z == 0) {
          g.fillStyle = '#4a4a4a';
          g.fillRect(x, y, 14, 6);
          g.fillRect(x + 4, y + 8, 14, 6)
        } else if (z == 1) {
          g.fillStyle = '#666';
          g.fillRect(x, y, 10, 13);
          g.fillRect(x + 2, y - 3, 6, 3);
          g.fillStyle = '#222';
          g.fillRect(x + 4, y, 2, 8);
          g.fillRect(x + 2, y + 2, 6, 2)
        } else if (z == 2) {
          g.fillStyle = '#444';
          g.fillRect(x + 5, y + 10, 3, 9);
          for (let k = 0; k < 4; k++) g.fillRect(x + 5 - k * 2, y + k * 3, 3 + k * 4, 3)
        } else {
          g.fillStyle = '#ccc';
          g.fillRect(x, y + 4, 14, 5);
          g.fillRect(x + 3, y, 8, 4)
        }
      }
      g.strokeStyle = '#fff';
      g.strokeRect(0, 0, S, S);
      const gl = g.createRadialGradient(p.x, p.y, 4, p.x, p.y, p.reach * 2);
      gl.addColorStop(0, '#ffb43a66');
      gl.addColorStop(1, '#ffb43a00');
      g.fillStyle = gl;
      g.fillRect(0, 0, S, S);
      for (const l of lamps) {
        const R2 = (c, x, y, w, h) => {
          g.fillStyle = c;
          g.fillRect(l.x + x, l.y + y, w, h)
        };
        if (l.on > 0) { // encendido: llama y área de daño
          g.fillStyle = '#ffb43a33';
          g.beginPath();
          g.arc(l.x, l.y, 48 + Math.sin(t * 8) * 2, 0, 7);
          g.fill();
          R2('#ccc', -6, -10, 12, 2);
          R2('#ccc', -5, -8, 10, 10);
          R2('#ffb43a', -4, -7, 8, 8);
          R2('#fff0b0', -1, -5, 2, 5);
          R2('#ccc', -1, 2, 2, 12);
          R2('#ccc', -4, 13, 8, 2)
        } else if (l.used) { // gastado: roto, caído y con humo
          R2('#444', -1, 6, 2, 8);
          R2('#444', -4, 13, 8, 2);
          R2('#444', 2, 10, 12, 2);
          R2('#333', 9, 6, 9, 8);
          R2('#000', 11, 8, 5, 4);
          R2('#555', 12, 8, 1, 2);
          R2('#555', 13, 10, 1, 2);
          for (let i = 0; i < 3; i++) R2('#777', 13 + Math.sin(t * 2 + i) * 2, 3 - ((t * 8 + i * 5) % 15), 2, 2)
        } else { // listo para encender: brillo que late
          R2('#ccc', -6, -10, 12, 2);
          R2('#ccc', -5, -8, 10, 10);
          R2('#000', -4, -7, 8, 8);
          R2('#ffb43a', -1, -4, 2, 2 + (t * 3 | 0) % 2);
          R2('#ccc', -1, 2, 2, 12);
          R2('#ccc', -4, 13, 8, 2)
        }
      }
      for (const c of drops) {
        if (c.ch) {
          g.fillStyle = '#ddd';
          g.fillRect(c.x - 6, c.y - 4, 12, 9);
          g.fillStyle = '#000';
          g.fillRect(c.x - 6, c.y - 1, 12, 1);
          g.fillRect(c.x - 1, c.y - 2, 2, 3)
        } else {
          g.fillStyle = '#fff';
          const w = 1 + Math.abs(Math.sin(t * 6 + c.x)) * 3;
          g.fillRect(c.x - w / 2, c.y - 2, w, 4)
        }
      }
      for (const f of foes) {
        const b = Math.sin(t * 9 + f.x * .1);
        g.globalAlpha = f.hit > 0 ? .4 : 1;
        put([BAT, SLIME, BRUTE, SKEL, GHOST, SPIDER][f.k], f.x, f.y + (f.k == 0 ? b * 2 : 0), f.s, f.x > p.x ? -1 : 1, f.k == 0 ? 0 : b * .12)
      }
      g.globalAlpha = p.inv > 0 && (t * 14 | 0) % 2 ? .3 : 1;
      const step = p.moving ? (t * 7 | 0) % 2 : 0;
      const latido = Math.sin(t * (p.moving ? 14 : 4)) * .035; // animación leve
      put(({
        k: [PALADIN, PALADIN],
        m: [MAGO, MAGO],
        i: [INVOCADOR, INVOCADOR]
      })[p.cl][step], p.x, p.y - step, 1, p.face, latido);
      g.globalAlpha = 1;
      for (const m of pets) {
        g.fillStyle = '#ffb43a55';
        g.beginPath();
        g.arc(m.x, m.y, 6, 0, 7);
        g.fill();
        put(PET, m.x, m.y, p.s.giant && m == pets[0] ? 1.3 : .6)
      }
      if (cofre) { // cofre de luz
        const { x, y } = cofre;
        g.fillStyle = '#ffb43a44';
        g.beginPath();
        g.arc(x, y, 16 + Math.sin(t * 4) * 2, 0, 7);
        g.fill();
        g.fillStyle = '#ffb43a';
        g.fillRect(x - 8, y - 6, 16, 12);
        g.fillStyle = '#5a3a00';
        g.fillRect(x - 8, y - 2, 16, 2);
        g.fillStyle = '#fff0b0';
        g.fillRect(x - 2, y - 3, 4, 5);
        g.fillText('$' + (CONFIG.precioCofre + wave), x - 8, y - 11);
      }
      for (const o of eb) {
        g.fillStyle = '#fff';
        g.fillRect(o.x - 3, o.y - 3, 6, 6);
        g.fillStyle = '#000';
        g.fillRect(o.x - 1, o.y - 1, 2, 2)
      }
      if (p.s.orb)
        for (let i = 0; i < 1 + p.s.orb; i++) {
          const a = t * 3 + i * 6.28 / (1 + p.s.orb);
          g.fillStyle = '#ffb43a';
          g.fillRect(p.x + Math.cos(a) * 26 - 3, p.y + Math.sin(a) * 26 - 3, 6, 6)
        }
      for (const f of foes)
        if (f.warn) {
          g.strokeStyle = '#fff';
          g.lineWidth = 1;
          g.beginPath();
          g.arc(f.bt == 3 ? f.tx : f.x, f.bt == 3 ? f.ty : f.y, 20 + Math.sin(t * 20) * 3, 0, 7);
          g.stroke();
          g.fillStyle = '#fff';
          g.fillText('!', f.x - 2, f.y - 26)
        }
      if (p.eye)
        for (const f of foes) {
          const w = 14 * f.s,
            y = f.y - 9 * f.s - 3;
          g.fillStyle = '#000';
          g.fillRect(f.x - w / 2 - 1, y - 1, w + 2, 4);
          g.fillStyle = '#fff';
          g.fillRect(f.x - w / 2, y, w * Math.max(0, f.hp / f.max), 2)
        }
      for (const o of shots) {
        g.fillStyle = '#ffb43a';
        g.fillRect(o.x - 3, o.y - 3, 6, 6);
        g.fillStyle = '#fff0b0';
        g.fillRect(o.x - 1, o.y - 1, 2, 2)
      }
      const sw = p.swing > 0,
        la = sw ? p.ang + p.arc * (1 - p.swing / .09) : p.face > 0 ? .3 : 2.8,
        ld = sw ? p.reach - 4 : 9,
        lx = p.x + Math.cos(la) * ld,
        ly = p.y + Math.sin(la) * ld;
      if (sw) {
        g.strokeStyle = '#ffb43a99';
        g.lineWidth = 7;
        g.beginPath();
        g.arc(p.x, p.y, p.reach - 4, p.ang - p.arc, la);
        g.stroke()
      }
      g.strokeStyle = HAS('k') ? '#ccc' : '#0000';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(p.x, p.y);
      g.lineTo(lx, ly);
      g.stroke();
      if (HAS('k')) g.drawImage(FAROL, Math.round(lx - 3), Math.round(ly - 6));
      g.font = 'bold 8px monospace';
      for (const e of fx) {
        g.fillStyle = e.c || '#fff';
        e.n ? g.fillText(e.n, e.x, e.y) : g.fillRect(e.x, e.y, 2, 2)
      }
      g.restore();
      g.restore();
      const vida = Math.max(0, p.hp) / p.max;
      g.fillStyle = '#000';
      g.fillRect(16, 9, 78, 9);
      g.fillStyle = '#ffb43a';
      g.fillRect(17, 11, 75 * vida, 5);
      g.fillStyle = '#fff0b0';
      g.fillRect(17, 11, 75 * vida, 1);
      g.fillStyle = '#ffb43a33';
      g.beginPath();
      g.arc(11, 14, 9 + Math.sin(t * 4), 0, 7);
      g.fill();
      g.drawImage(FAROL, 4, 3, 14, 22);
      g.fillStyle = '#fff';
      g.fillText(wave % 5 ? `Oleada ${wave} · quedan ${left+foes.length}` : wave % CONFIG.cadaMegaJefe ? JEFES[(wave / 5 - 1) % 4] : 'MEGA JEFE', 6, 35);
      g.fillText('$ ' + p.gold, 98, 16);
      if (joy) {
        g.strokeStyle = '#ffffff88';
        g.lineWidth = 2;
        g.beginPath();
        g.arc(joy.x, joy.y, 24, 0, 7);
        g.stroke();
        g.fillStyle = '#ffffffaa';
        g.beginPath();
        g.arc(joy.x + joy.dx * 24, joy.y + joy.dy * 24, 9, 0, 7);
        g.fill()
      }
    }


    // ============ 13. ARRANQUE ============
    // Dibuja con la posición en píxeles enteros (evita el temblor al caminar)
    function dibujarEstable() {
      if (!p) return draw();
      const x = p.x, y = p.y;
      p.x = Math.round(x);
      p.y = Math.round(y);
      draw();
      p.x = x;
      p.y = y;
    }

    // Empuja a los enemigos que se pisan entre sí
    function separar() {
      for (let i = 0; i < foes.length; i++)
        for (let j = i + 1; j < foes.length; j++) {
          const a = foes[i], b = foes[j], min = 6 * (a.s + b.s);
          let dx = b.x - a.x, dy = b.y - a.y, h = Math.hypot(dx, dy);
          if (h >= min) continue;
          if (!h) { dx = 1; dy = 0; h = 1 }
          const k = (min - h) / h / 2, pa = a.s > b.s ? 0 : b.s > a.s ? 2 : 1;
          a.x -= dx * k * pa; a.y -= dy * k * pa;
          b.x += dx * k * (2 - pa); b.y += dy * k * (2 - pa);
        }
    }

    function loop(now) {
      const d = Math.min(.05, (now - last) / 1000 || 0);
      last = now;
      if (state == 'play' && !document.hidden) {
        update(d);
        separar()
      }
      dibujarEstable();
      requestAnimationFrame(loop)
    }
    const hb = document.getElementById('hb');
    hb.onclick = title;
    title();
    requestAnimationFrame(loop);
  </script>
<script>if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js')</script></body>

</html>
