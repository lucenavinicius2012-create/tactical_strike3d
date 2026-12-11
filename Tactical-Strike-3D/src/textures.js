(function () {
  window.CS3D = window.CS3D || {};

  function makeCanvasTexture(size, drawFn, repeatX = 1, repeatY = 1) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    drawFn(ctx, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 8;
    return tex;
  }

  function addNoise(ctx, size, amount, alpha) {
    const img = ctx.getImageData(0, 0, size, size);
    const data = img.data;
    for (let i = 0; i < data.length; i += 4) {
      const n = (Math.random() - 0.5) * amount;
      data[i] = Math.max(0, Math.min(255, data[i] + n));
      data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + n));
      data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + n));
      if (alpha !== undefined) data[i + 3] = alpha;
    }
    ctx.putImageData(img, 0, 0);
  }

  window.CS3D.createTextures = function () {
    // 1. Chão realista de favela (asfalto remendado, calçamento gasto, rachaduras e manchas de chuva)
    const favelaGround = makeCanvasTexture(512, (ctx, s) => {
      ctx.fillStyle = '#56595e';
      ctx.fillRect(0, 0, s, s);

      // Paralelepípedo desgastado / lajotas de concreto
      const rows = 16;
      const rowH = s / rows;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * 24;
        for (let x = -24; x < s + 24; x += 48) {
          const shade = (Math.random() - 0.5) * 22;
          ctx.fillStyle = `rgb(${90 + shade}, ${91 + shade}, ${95 + shade})`;
          ctx.fillRect(x + offset + 2, r * rowH + 2, 44, rowH - 3.5);
          // Brilho superior sutil para sensação de relevo
          ctx.fillStyle = 'rgba(255,255,255,0.05)';
          ctx.fillRect(x + offset + 2, r * rowH + 2, 44, 3);
        }
      }

      // Manchas de poeira, terra e umidade
      for (let i = 0; i < 32; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(42, 38, 35, 0.22)' : 'rgba(138, 118, 96, 0.16)';
        ctx.beginPath();
        ctx.arc(Math.random() * s, Math.random() * s, 14 + Math.random() * 44, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rachaduras sutis no concreto
      ctx.strokeStyle = 'rgba(25, 22, 20, 0.35)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        let cx = Math.random() * s;
        let cy = Math.random() * s;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        for (let k = 0; k < 5; k++) {
          cx += (Math.random() - 0.5) * 48;
          cy += (Math.random() - 0.5) * 48;
          ctx.lineTo(cx, cy);
        }
        ctx.stroke();
      }
      addNoise(ctx, s, 28);
    }, 16, 16);

    // 2. Tijolo Baiano Realista (512px com argamassa funda, reboco parcial e escorrido de chuva)
    const terracottaBrick = makeCanvasTexture(512, (ctx, s) => {
      ctx.fillStyle = '#6f6b64'; // cimento / argamassa
      ctx.fillRect(0, 0, s, s);

      const rows = 12;
      const cols = 6;
      const rowH = s / rows;
      const colW = s / cols;

      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (colW * 0.5);
        for (let c = -1; c <= cols; c++) {
          const x = c * colW + offset;
          const y = r * rowH;
          const shade = (Math.random() - 0.5) * 30;
          const cr = Math.min(218, Math.max(108, 168 + shade));
          const cg = Math.min(132, Math.max(54, 84 + shade * 0.55));
          const cb = Math.min(92, Math.max(36, 56 + shade * 0.4));

          // Sombra da junta inferior
          ctx.fillStyle = 'rgba(30, 24, 20, 0.55)';
          ctx.fillRect(x + 2, y + 4, colW - 4, rowH - 4);

          ctx.fillStyle = `rgb(${cr}, ${cg}, ${cb})`;
          ctx.fillRect(x + 3, y + 3, colW - 6, rowH - 6);

          // Sulcos característicos do tijolo baiano
          ctx.fillStyle = 'rgba(55, 24, 14, 0.24)';
          ctx.fillRect(x + 5, y + rowH * 0.34, colW - 10, 2.5);
          ctx.fillRect(x + 5, y + rowH * 0.66, colW - 10, 2.5);

          // Reboco respingado aleatório
          if (Math.random() < 0.14) {
            ctx.fillStyle = 'rgba(132, 128, 120, 0.45)';
            ctx.fillRect(x + 4, y + 4, colW * 0.65, rowH * 0.65);
          }
        }
      }

      // Escorrido de chuva no topo e umidade na base
      const botGrad = ctx.createLinearGradient(0, s * 0.64, 0, s);
      botGrad.addColorStop(0, 'rgba(28, 22, 18, 0)');
      botGrad.addColorStop(1, 'rgba(28, 22, 18, 0.42)');
      ctx.fillStyle = botGrad;
      ctx.fillRect(0, s * 0.64, s, s * 0.36);

      const topGrad = ctx.createLinearGradient(0, 0, 0, s * 0.14);
      topGrad.addColorStop(0, 'rgba(20, 18, 16, 0.35)');
      topGrad.addColorStop(1, 'rgba(20, 18, 16, 0)');
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, s, s * 0.14);

      addNoise(ctx, s, 26);
    }, 2, 1);

    // 3. Fachadas rebocadas realistas com desgaste, manchas e janelas com veneziana/grade
    function makeFavelaPlaster(baseHex, trimHex, withWindow = true) {
      return makeCanvasTexture(512, (ctx, s) => {
        ctx.fillStyle = baseHex;
        ctx.fillRect(0, 0, s, s);

        // Desgaste natural do reboco e tinta queimada de sol
        for (let i = 0; i < 35; i++) {
          ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(26,20,16,0.10)';
          ctx.beginPath();
          ctx.arc(Math.random() * s, Math.random() * s, 18 + Math.random() * 58, 0, Math.PI * 2);
          ctx.fill();
        }

        // Trecho de reboco descascado mostrando tijolo por baixo
        ctx.fillStyle = '#9c5439';
        ctx.fillRect(28, s - 92, 54, 30);
        ctx.fillStyle = 'rgba(70,66,62,0.5)';
        ctx.fillRect(28, s - 78, 54, 3);

        // Rodapé de cimento queimado
        ctx.fillStyle = 'rgba(64, 66, 70, 0.56)';
        ctx.fillRect(0, s - 56, s, 56);

        // Janela realista com sombra, vidro escuro, veneziana e grade de ferro
        if (withWindow) {
          // Sombra projetada da moldura
          ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
          ctx.fillRect(172, 134, 152, 148);
          // Interior escuro + reflexo azulado
          const winGrad = ctx.createLinearGradient(168, 126, 316, 268);
          winGrad.addColorStop(0, '#16212e');
          winGrad.addColorStop(0.6, '#0d131a');
          winGrad.addColorStop(1, '#243447');
          ctx.fillStyle = winGrad;
          ctx.fillRect(168, 126, 148, 142);

          // Moldura de alvenaria
          ctx.strokeStyle = trimHex;
          ctx.lineWidth = 12;
          ctx.strokeRect(168, 126, 148, 142);

          // Grade metálica
          ctx.strokeStyle = '#2d3748';
          ctx.lineWidth = 5;
          for (let gx = 204; gx < 310; gx += 36) {
            ctx.beginPath();
            ctx.moveTo(gx, 126);
            ctx.lineTo(gx, 268);
            ctx.stroke();
          }
          ctx.beginPath();
          ctx.moveTo(168, 197);
          ctx.lineTo(316, 197);
          ctx.stroke();

          // Peitoril de concreto
          ctx.fillStyle = '#8b8f94';
          ctx.fillRect(156, 266, 172, 14);
        }

        // Escorrido de água sob a laje
        const topGrad = ctx.createLinearGradient(0, 0, 0, 74);
        topGrad.addColorStop(0, 'rgba(20, 16, 14, 0.42)');
        topGrad.addColorStop(1, 'rgba(20, 16, 14, 0)');
        ctx.fillStyle = topGrad;
        ctx.fillRect(0, 0, s, 74);

        addNoise(ctx, s, 26);
      }, 1, 1);
    }

    const favelaYellow = makeFavelaPlaster('#cca042', '#e8dcc0', true);
    const favelaBlue = makeFavelaPlaster('#3b6f96', '#d0e0ec', true);
    const favelaCoral = makeFavelaPlaster('#b86048', '#ebd5cb', true);
    const favelaGreen = makeFavelaPlaster('#467f60', '#cde3d6', true);
    const favelaCream = makeFavelaPlaster('#bfb49e', '#867d6f', false);

    // 4. Telhado de zinco / fibrocimento oxidado
    const zincRoof = makeCanvasTexture(256, (ctx, s) => {
      ctx.fillStyle = '#6e737a';
      ctx.fillRect(0, 0, s, s);
      for (let x = 0; x < s; x += 14) {
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.fillRect(x, 0, 5, s);
        ctx.fillStyle = 'rgba(20,24,28,0.34)';
        ctx.fillRect(x + 7, 0, 5, s);
      }
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = 'rgba(128, 62, 32, 0.28)';
        ctx.beginPath();
        ctx.arc(Math.random() * s, Math.random() * s, 8 + Math.random() * 22, 0, Math.PI * 2);
        ctx.fill();
      }
      addNoise(ctx, s, 22);
    }, 2, 2);

    // 5. Caixa d'água azul
    const waterTankBlue = makeCanvasTexture(128, (ctx, s) => {
      ctx.fillStyle = '#1b6db8';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#13508a';
      ctx.fillRect(0, 24, s, 10);
      ctx.fillRect(0, 78, s, 10);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(0, 34, s, 5);
      addNoise(ctx, s, 14);
    });

    // 6. Muro com grafite realista
    const graffitiWall = makeCanvasTexture(512, (ctx, s) => {
      ctx.fillStyle = '#7c8086';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.moveTo(0, s * 0.74);
      ctx.lineTo(s * 0.45, s * 0.2);
      ctx.lineTo(s * 0.7, s * 0.74);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#059669';
      ctx.beginPath();
      ctx.arc(s * 0.72, s * 0.44, 88, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1d4ed8';
      ctx.lineWidth = 24;
      ctx.beginPath();
      ctx.moveTo(28, s * 0.82);
      ctx.quadraticCurveTo(s * 0.5, s * 0.42, s - 28, s * 0.78);
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.font = '900 66px Segoe UI, sans-serif';
      ctx.fillText('MORRO', 112, 240);
      addNoise(ctx, s, 26);
    }, 1, 1);

    // 7. Caixas de madeira
    const woodCrate = makeCanvasTexture(256, (ctx, s) => {
      ctx.fillStyle = '#8f6338';
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 32) {
        ctx.fillStyle = (y / 32) % 2 === 0 ? '#875c32' : '#966b3f';
        ctx.fillRect(0, y, s, 30);
        ctx.fillStyle = '#472c14';
        ctx.fillRect(0, y + 30, s, 2);
      }
      ctx.strokeStyle = '#6e4722';
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.moveTo(18, 18);
      ctx.lineTo(s - 18, s - 18);
      ctx.stroke();
      ctx.strokeStyle = '#5e3b1b';
      ctx.lineWidth = 24;
      ctx.strokeRect(12, 12, s - 24, s - 24);
      addNoise(ctx, s, 22);
    });

    // 8. Concreto de laje / escada
    const concrete = makeCanvasTexture(256, (ctx, s) => {
      ctx.fillStyle = '#83878c';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = 'rgba(42,46,52,0.4)';
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, s - 4, s - 4);
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(35,35,38,0.16)' : 'rgba(220,220,225,0.08)';
        ctx.beginPath();
        ctx.arc(Math.random() * s, Math.random() * s, 8 + Math.random() * 24, 0, Math.PI * 2);
        ctx.fill();
      }
      addNoise(ctx, s, 26);
    }, 2, 2);

    // 9. Portão / Tapume metálico enferrujado
    const metalGate = makeCanvasTexture(256, (ctx, s) => {
      ctx.fillStyle = '#33414e';
      ctx.fillRect(0, 0, s, s);
      for (let x = 0; x < s; x += 22) {
        ctx.fillStyle = '#242f39';
        ctx.fillRect(x, 0, 8, s);
        ctx.fillStyle = 'rgba(255,255,255,0.07)';
        ctx.fillRect(x + 8, 0, 4, s);
      }
      // Ferrugem na base
      const rust = ctx.createLinearGradient(0, s * 0.65, 0, s);
      rust.addColorStop(0, 'rgba(130, 58, 28, 0)');
      rust.addColorStop(1, 'rgba(130, 58, 28, 0.45)');
      ctx.fillStyle = rust;
      ctx.fillRect(0, s * 0.65, s, s * 0.35);
      ctx.strokeStyle = '#1b222a';
      ctx.lineWidth = 12;
      ctx.strokeRect(6, 6, s - 12, s - 12);
      addNoise(ctx, s, 20);
    });

    // 10. Porta de madeira de casa de favela
    const woodDoor = makeCanvasTexture(256, (ctx, s) => {
      ctx.fillStyle = '#5c3c24';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#382214';
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, s - 16, s - 16);
      ctx.strokeRect(30, 28, s - 60, 86);
      ctx.strokeRect(30, 134, s - 60, 88);
      ctx.fillStyle = '#d4af37';
      ctx.beginPath();
      ctx.arc(s - 34, s * 0.54, 8, 0, Math.PI * 2);
      ctx.fill();
      addNoise(ctx, s, 18);
    });

    // 11. Céu realista de fim de tarde (Golden Hour Dome)
    const skyDome = makeCanvasTexture(512, (ctx, s) => {
      const grad = ctx.createLinearGradient(0, 0, 0, s);
      grad.addColorStop(0.0, '#1d4d82');
      grad.addColorStop(0.32, '#4a85bc');
      grad.addColorStop(0.55, '#a8c6dc');
      grad.addColorStop(0.72, '#efc393');
      grad.addColorStop(0.84, '#d99a6c');
      grad.addColorStop(1.0, '#8f705b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, s, s);

      // Nuvens finas iluminadas pelo sol
      for (let i = 0; i < 24; i++) {
        const cx = Math.random() * s;
        const cy = s * 0.25 + Math.random() * (s * 0.35);
        const rw = 40 + Math.random() * 90;
        const rh = 8 + Math.random() * 18;
        ctx.fillStyle = 'rgba(255, 240, 218, 0.16)';
        ctx.beginPath();
        ctx.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }, 1, 1);

    // 12. Site Spray Decal (A or B)
    function makeSiteDecal(letter) {
      return makeCanvasTexture(256, (ctx, s) => {
        ctx.clearRect(0, 0, s, s);
        ctx.strokeStyle = 'rgba(225, 42, 42, 0.85)';
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.arc(s / 2, s / 2, 92, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = 'rgba(225, 42, 42, 0.9)';
        ctx.font = '900 130px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(letter, s / 2, s / 2 + 8);
      });
    }

    return {
      favelaGround,
      terracottaBrick,
      favelaYellow,
      favelaBlue,
      favelaCoral,
      favelaGreen,
      favelaCream,
      zincRoof,
      waterTankBlue,
      graffitiWall,
      woodCrate,
      concrete,
      metalGate,
      woodDoor,
      skyDome,
      siteA: makeSiteDecal('A'),
      siteB: makeSiteDecal('B'),
    };
  };
})();
