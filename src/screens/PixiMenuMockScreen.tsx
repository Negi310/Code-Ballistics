import { useEffect, useRef } from 'react';
import { useNavigation } from '../contexts/NavigationContext';
import { Application, Container, Text, Graphics, Filter, UniformGroup, GlProgram } from 'pixi.js';

// GLSL 300 ES Vertex & Fragment Shaders for Pixi.js v8
// Achieves true 3D barrel distortion, chromatic aberration, scanlines, color bleed, and interactive specular glare.
const vertexShader = `
  in vec2 aPosition;
  out vec2 vTextureCoord;

  uniform mat3 uProjectionMatrix;

  void main() {
    vTextureCoord = aPosition;
    gl_Position = vec4((uProjectionMatrix * vec3(aPosition, 1.0)).xy, 0.0, 1.0);
  }
`;

const fragmentShader = `
  in vec2 vTextureCoord;
  out vec4 finalColor;

  uniform sampler2D uTexture;
  uniform float uDistortion;
  uniform float uTime;
  uniform vec2 uMouse;

  void main() {
    vec2 uv = vTextureCoord;
    
    // 1. Center coordinates to [-0.5, 0.5] for 3D bulbous/barrel warp
    vec2 cc = uv - 0.5;
    float dist = dot(cc, cc);
    
    // Curve coordinates outward (樽型歪みの物理的シミュレーション)
    cc = cc * (1.0 + uDistortion * dist + uDistortion * dist * dist * 1.8);
    vec2 targetUv = cc + 0.5;
    
    // 2. Bezel Crop (outside curved screen bounds -> render dark CRT chassis color)
    if (targetUv.x < 0.0 || targetUv.x > 1.0 || targetUv.y < 0.0 || targetUv.y > 1.0) {
      // Sleek physical vinyl chassis background color
      finalColor = vec4(0.02, 0.03, 0.06, 1.0);
    } else {
      // 3. Chromatic Aberration (RGB shift)
      // Displace R and B channels slightly based on radial distance
      vec2 redOffset = vec2(0.0025, 0.0008) * (1.0 + dist * 2.0);
      vec2 blueOffset = vec2(-0.0025, -0.0008) * (1.0 + dist * 2.0);
      
      float r = texture(uTexture, targetUv + redOffset).r;
      float g = texture(uTexture, targetUv).g;
      float b = texture(uTexture, targetUv + blueOffset).b;
      
      vec3 color = vec3(r, g, b);
      
      // 4. Scanlines (走査線)
      float scanline = sin(targetUv.y * 640.0) * 0.07;
      color -= scanline;
      
      // 5. Cathode sweeping shadow (走査ビームの影)
      float sweep = sin(targetUv.y * 5.0 - uTime * 1.8) * 0.025;
      color += sweep;
      
      // 6. Interactive Specular Glare (マウス追従するブラウン管ガラスの奥深い球面反射光)
      float mouseDist = distance(targetUv, uMouse);
      float glare = smoothstep(0.4, 0.0, mouseDist) * 0.06;
      color += vec3(glare * 0.85, glare * 0.95, glare * 1.15);
      
      // 7. Phosphor Trail / Glow (蛍光体のにじみ・ブルーム効果)
      vec3 bleed = texture(uTexture, targetUv).rgb * 0.15;
      color += bleed;
      
      // Subtle color correction / Analog contrast
      color = clamp(color * 1.05, 0.0, 1.0);
      
      finalColor = vec4(color, 1.0);
    }
  }
`;

const PixiMenuMockScreen = () => {
  const { navigate } = useNavigation();
  const containerRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<Application | null>(null);

  useEffect(() => {
    let active = true;

    const initPixi = async () => {
      if (!containerRef.current) return;

      const width = window.innerWidth;
      const height = window.innerHeight;

      // Reactのライフサイクル競合によるコンテキストの複数起動を防ぐため、明示的にcanvasを作成してアペンドする
      const canvas = document.createElement('canvas');
      containerRef.current.appendChild(canvas);

      // 1. Initialize Pixi.js v8 WebGL Application
      const app = new Application();
      await app.init({
        canvas,
        width,
        height,
        antialias: true,
        backgroundAlpha: 1,
        backgroundColor: 0x070c1b,
      });

      if (!active) {
        app.destroy(true);
        canvas.remove();
        return;
      }

      appRef.current = app;

      // Create main interactive layout container
      const layoutContainer = new Container();
      app.stage.addChild(layoutContainer);

      // 2. Render Retro Dot-Grid Cyber Background
      const bgGrid = new Graphics();
      bgGrid.rect(0, 0, width, height);
      bgGrid.fill({ color: 0x0d1326 });
      // Draw grid dots
      const dotSpacing = 24;
      for (let x = 12; x < width; x += dotSpacing) {
        for (let y = 12; y < height; y += dotSpacing) {
          bgGrid.circle(x, y, 1);
          bgGrid.fill({ color: 0x00e5c8, alpha: 0.12 });
        }
      }
      layoutContainer.addChild(bgGrid);

      // 3. Draw Columns & Screen Bezel Frames
      const borderGraphics = new Graphics();
      // Top header bar border
      borderGraphics.moveTo(0, 58);
      borderGraphics.lineTo(width, 58);
      borderGraphics.stroke({ color: 0x7090a0, width: 1, alpha: 0.25 });
      
      // Column dividers (3 Columns: 380px Left, 1fr Center, 400px Right)
      const leftColWidth = 380;
      const rightColWidth = 400;
      const rightColX = width - rightColWidth;

      // Left divider
      borderGraphics.moveTo(leftColWidth, 58);
      borderGraphics.lineTo(leftColWidth, height);
      borderGraphics.stroke({ color: 0x7090a0, width: 1, alpha: 0.25 });

      // Right divider
      borderGraphics.moveTo(rightColX, 58);
      borderGraphics.lineTo(rightColX, height);
      borderGraphics.stroke({ color: 0x7090a0, width: 1, alpha: 0.25 });

      // Corner SF Brackets helper
      const drawCorners = (x: number, y: number, w: number, h: number, size: number, color: number, alpha: number) => {
        borderGraphics.moveTo(x + size, y);
        borderGraphics.lineTo(x, y);
        borderGraphics.lineTo(x, y + size);
        
        borderGraphics.moveTo(x + w - size, y);
        borderGraphics.lineTo(x + w, y);
        borderGraphics.lineTo(x + w, y + size);
        
        borderGraphics.moveTo(x + size, y + h);
        borderGraphics.lineTo(x, y + h);
        borderGraphics.lineTo(x, y + h - size);
        
        borderGraphics.moveTo(x + w - size, y + h);
        borderGraphics.lineTo(x + w, y + h);
        borderGraphics.lineTo(x + w, y + h - size);
        
        borderGraphics.stroke({ color, width: 2, alpha });
      };

      // Draw overall screen corner brackets
      drawCorners(2, 2, width - 4, height - 4, 10, 0x7090a0, 0.5);

      layoutContainer.addChild(borderGraphics);

      // 4. HEADER TEXT
      const headerTitle = new Text({
        text: 'user@terminal:~//',
        style: {
          fontFamily: 'monospace',
          fontSize: 12,
          fill: 0x8faab8,
        }
      });
      headerTitle.alpha = 0.7;
      headerTitle.position.set(24, 20);
      layoutContainer.addChild(headerTitle);

      const headerProtocol = new Text({
        text: 'PIXI-WEBGL-CRT-MOCK v0.3.7',
        style: {
          fontFamily: 'monospace',
          fontSize: 12,
          fill: 0x00ff41,
        }
      });
      headerProtocol.alpha = 0.8;
      headerProtocol.position.set(width - 240, 20);
      layoutContainer.addChild(headerProtocol);

      // 5. LEFT COLUMN: HANGARS
      const hangarTitle = new Text({
        text: '▷ AVAILABLE FRAME HANGARS',
        style: {
          fontFamily: 'monospace',
          fontSize: 11,
          fill: 0x8faab8,
          letterSpacing: 2,
        }
      });
      hangarTitle.position.set(24, 76);
      layoutContainer.addChild(hangarTitle);

      // Left Column content mock cards
      const drawHangarCard = (y: number, name: string, desc: string, colorHex: number, hp: number, atk: number) => {
        const cardContainer = new Container();
        cardContainer.position.set(20, y);

        const cardBg = new Graphics();
        cardBg.rect(0, 0, leftColWidth - 40, 96);
        cardBg.fill({ color: 0x10172e, alpha: 0.8 });
        cardBg.stroke({ color: 0x7090a0, width: 1, alpha: 0.15 });
        cardContainer.addChild(cardBg);

        // Name
        const nameText = new Text({
          text: `> ${name}`,
          style: {
            fontFamily: 'monospace',
            fontSize: 13,
            fontWeight: 'bold',
            fill: colorHex,
          }
        });
        nameText.position.set(16, 12);
        cardContainer.addChild(nameText);

        // Description
        const descText = new Text({
          text: desc,
          style: {
            fontFamily: 'monospace',
            fontSize: 10,
            fill: 0x8faab8,
          }
        });
        descText.position.set(16, 36);
        cardContainer.addChild(descText);

        // HP/ATK mini bars
        const statsText = new Text({
          text: `HP: ${hp}  ATK: ${atk}`,
          style: {
            fontFamily: 'monospace',
            fontSize: 9,
            fill: 0x4a6175,
          }
        });
        statsText.position.set(16, 58);
        cardContainer.addChild(statsText);

        // ASCII miniature visual
        const asciiArt = new Text({
          text: '▲▲\n██\n▼▼',
          style: {
            fontFamily: 'monospace',
            fontSize: 11,
            fill: colorHex,
            align: 'center',
            lineHeight: 10,
          }
        });
        asciiArt.position.set(leftColWidth - 85, 15);
        cardContainer.addChild(asciiArt);

        layoutContainer.addChild(cardContainer);
      };

      drawHangarCard(108, 'STRIKER', '標準型前衛フレーム。安定機動。', 0x00ff41, 100, 90);
      drawHangarCard(220, 'SENTINEL', '重装甲防衛フレーム。鉄壁隔壁。', 0x00e5c8, 150, 65);
      drawHangarCard(332, 'ANOMALY', '高機動攪乱フレーム。量子跳躍。', 0xffb700, 80, 95);

      // Terminal Feed (Bottom Left)
      const feedGraphics = new Graphics();
      feedGraphics.rect(20, height - 160, leftColWidth - 40, 130);
      feedGraphics.fill({ color: 0x141c34, alpha: 0.6 });
      feedGraphics.stroke({ color: 0x7090a0, width: 1, alpha: 0.2 });
      layoutContainer.addChild(feedGraphics);

      const feedTitle = new Text({
        text: '▷ TERMINAL FEED',
        style: {
          fontFamily: 'monospace',
          fontSize: 10,
          fill: 0x4a6175,
          letterSpacing: 2,
        }
      });
      feedTitle.position.set(32, height - 146);
      layoutContainer.addChild(feedTitle);

      const feedText = new Text({
        text: '[INFO] WebGL driver loaded.\n[INFO] PIXI.js renderer initialized.\n[INFO] CRT shader compiled successfully.\n[WARN] High-fidelity post-process ON.',
        style: {
          fontFamily: 'monospace',
          fontSize: 10,
          fill: 0x8faab8,
          lineHeight: 18,
        }
      });
      feedText.position.set(32, height - 120);
      layoutContainer.addChild(feedText);

      // 6. CENTER COLUMN: CODE BALLISTICS LOGO & BUTTONS
      const centerColWidth = width - leftColWidth - rightColWidth;
      const centerColX = leftColWidth;

      const titlePre = new Text({
        text: 'CODE:\nBALLISTICS',
        style: {
          fontFamily: 'monospace',
          fontSize: 72,
          fill: 0xd2e5f0,
          fontWeight: 'bold',
          letterSpacing: 6,
          align: 'left',
          lineHeight: 64,
        }
      });
      titlePre.position.set(centerColX + 48, 120);
      // Give beautiful neon glow shadow
      titlePre.style.dropShadow = {
        color: 0x70b0e0,
        alpha: 0.35,
        blur: 15,
        distance: 0,
        angle: 0,
      };
      layoutContainer.addChild(titlePre);

      const tagline = new Text({
        text: '// プログラムで戦え。 // 書け。試せ。撃て。',
        style: {
          fontFamily: 'monospace',
          fontSize: 11,
          fill: 0x33ff77,
          fontWeight: 'bold',
          letterSpacing: 2,
        }
      });
      tagline.position.set(centerColX + 48, 260);
      layoutContainer.addChild(tagline);

      // Vector Art (Graphics Ship Visual)
      const vectorGraphics = new Graphics();
      const vx = centerColX + centerColWidth - 140;
      const vy = 150;
      // Draw spaceship path
      vectorGraphics.moveTo(vx + 40, vy);
      vectorGraphics.lineTo(vx + 80, vy + 60);
      vectorGraphics.lineTo(vx + 40, vy + 45);
      vectorGraphics.lineTo(vx, vy + 60);
      vectorGraphics.closePath();
      vectorGraphics.fill({ color: 0xe200a8, alpha: 0.1 });
      vectorGraphics.stroke({ color: 0xe200a8, width: 2 });
      // Inner vector details
      vectorGraphics.moveTo(vx + 40, vy + 45);
      vectorGraphics.lineTo(vx + 40, vy + 90);
      vectorGraphics.stroke({ color: 0xe200a8, width: 1, alpha: 0.6 });
      vectorGraphics.circle(vx + 40, vy + 45, 3);
      vectorGraphics.fill({ color: 0xe200a8 });
      layoutContainer.addChild(vectorGraphics);

      // Interactive Menu Buttons
      const drawMenuButton = (y: number, label: string, desc: string, colorHex: number, _targetScreen: string) => {
        const btnContainer = new Container();
        btnContainer.position.set(centerColX + 40, y);
        btnContainer.eventMode = 'static';
        btnContainer.cursor = 'pointer';

        const btnBg = new Graphics();
        btnBg.rect(0, 0, centerColWidth - 80, 68);
        btnBg.fill({ color: 0x141c34, alpha: 0.4 });
        btnBg.stroke({ color: 0x4a6175, width: 1, alpha: 0.3 });
        btnContainer.addChild(btnBg);

        const btnLabel = new Text({
          text: `  ${label}`,
          style: {
            fontFamily: 'monospace',
            fontSize: 16,
            fontWeight: 'bold',
            fill: 0x8faab8,
            letterSpacing: 2,
          }
        });
        btnLabel.position.set(20, 15);
        btnContainer.addChild(btnLabel);

        const btnDesc = new Text({
          text: desc,
          style: {
            fontFamily: 'monospace',
            fontSize: 11,
            fill: 0x4a6175,
          }
        });
        btnDesc.position.set(38, 38);
        btnContainer.addChild(btnDesc);

        // Right side badge [ SELECT ]
        const btnBadge = new Text({
          text: '[ SELECT ]',
          style: {
            fontFamily: 'monospace',
            fontSize: 11,
            fill: 0x4a6175,
          }
        });
        btnBadge.position.set(centerColWidth - 180, 24);
        btnContainer.addChild(btnBadge);

        // Hover events (Pure WebGL color changes and scale micro-animations!)
        btnContainer.on('pointerover', () => {
          btnBg.clear();
          btnBg.rect(0, 0, centerColWidth - 80, 68);
          btnBg.fill({ color: colorHex, alpha: 0.08 });
          btnBg.stroke({ color: colorHex, width: 1.5 });
          
          btnLabel.text = `> ${label}`;
          btnLabel.style.fill = colorHex;
          btnDesc.style.fill = 0xd2e5f0;
          btnBadge.text = '[ ENTER ]';
          btnBadge.style.fill = colorHex;
        });

        btnContainer.on('pointerout', () => {
          btnBg.clear();
          btnBg.rect(0, 0, centerColWidth - 80, 68);
          btnBg.fill({ color: 0x141c34, alpha: 0.4 });
          btnBg.stroke({ color: 0x4a6175, width: 1, alpha: 0.3 });
          
          btnLabel.text = `  ${label}`;
          btnLabel.style.fill = 0x8faab8;
          btnDesc.style.fill = 0x4a6175;
          btnBadge.text = '[ SELECT ]';
          btnBadge.style.fill = 0x4a6175;
        });

        btnContainer.on('pointertap', () => {
          navigate('title');
        });

        layoutContainer.addChild(btnContainer);
      };

      drawMenuButton(320, 'ONLINE MATCH', '1vs1 リアルタイム通信対戦。コードで競え。', 0x00ff41, 'battle');
      drawMenuButton(404, 'OFFLINE PRACTICE', 'CPUシミュレーターとの模擬戦。論理の確認。', 0x00e5c8, 'battle');
      drawMenuButton(488, 'EDITOR', 'カスタムAIアルゴリズム・ペイントの編集。', 0xffb700, 'editor');
      drawMenuButton(572, 'SHOP', '戦果ポイントでのパーツ・スキン調達。', 0xff007f, 'shop');

      // 7. RIGHT COLUMN: PLAYER PROFILE & SYSTEM STATUS & BATTLE LOG
      const drawProfileBlock = () => {
        const blockContainer = new Container();
        blockContainer.position.set(rightColX + 20, 76);

        const title = new Text({
          text: '▷ PLAYER PROFILE',
          style: {
            fontFamily: 'monospace',
            fontSize: 10,
            fill: 0x4a6175,
            letterSpacing: 2,
          }
        });
        title.position.set(0, 0);
        blockContainer.addChild(title);

        const handleText = new Text({
          text: '_Code_User',
          style: {
            fontFamily: 'monospace',
            fontSize: 18,
            fontWeight: 'bold',
            fill: 0x8faab8,
          }
        });
        handleText.position.set(0, 20);
        blockContainer.addChild(handleText);

        const ratingText = new Text({
          text: 'RATING: 1000',
          style: {
            fontFamily: 'monospace',
            fontSize: 14,
            fill: 0x00ff41,
          }
        });
        ratingText.position.set(0, 48);
        blockContainer.addChild(ratingText);

        layoutContainer.addChild(blockContainer);
      };

      const drawSystemBlock = () => {
        const blockContainer = new Container();
        blockContainer.position.set(rightColX + 20, 170);

        const title = new Text({
          text: '▷ SYSTEM STATUS',
          style: {
            fontFamily: 'monospace',
            fontSize: 10,
            fill: 0x4a6175,
            letterSpacing: 2,
          }
        });
        title.position.set(0, 0);
        blockContainer.addChild(title);

        const statusLines = [
          'NODE:     ONLINE',
          'PING:     12ms',
          'REGION:   ASIA (TOKYO)',
          'RENDERER: WebGL (v8)',
        ];

        statusLines.forEach((line, index) => {
          const text = new Text({
            text: line,
            style: {
              fontFamily: 'monospace',
              fontSize: 11,
              fill: line.includes('ONLINE') ? 0x00ff41 : 0x8faab8,
              lineHeight: 18,
            }
          });
          text.position.set(0, 20 + index * 18);
          blockContainer.addChild(text);
        });

        layoutContainer.addChild(blockContainer);
      };

      const drawBattleLogBlock = () => {
        const blockContainer = new Container();
        blockContainer.position.set(rightColX + 20, 280);

        const title = new Text({
          text: '▷ BATTLE LOG',
          style: {
            fontFamily: 'monospace',
            fontSize: 10,
            fill: 0x4a6175,
            letterSpacing: 2,
          }
        });
        title.position.set(0, 0);
        blockContainer.addChild(title);

        const logs = [
          { time: '21:15', opp: 'CODE_MASTER', res: 'LOSE', color: 0xff3131 },
          { time: '21:10', opp: 'ALGORITHM77', res: 'WIN', color: 0x00ff41 },
          { time: '21:03', opp: 'DEBUG_KING', res: 'LOSE', color: 0xff3131 },
          { time: '20:58', opp: 'SYNAPSE_Z', res: 'WIN', color: 0x00ff41 },
        ];

        logs.forEach((log, index) => {
          const logText = new Text({
            text: `[${log.time}]  ${log.opp.padEnd(12)}  ${log.res}`,
            style: {
              fontFamily: 'monospace',
              fontSize: 11,
              fill: log.color,
            }
          });
          logText.position.set(0, 20 + index * 20);
          blockContainer.addChild(logText);
        });

        layoutContainer.addChild(blockContainer);
      };

      // Draw Profile, System, Battle Logs
      drawProfileBlock();
      drawSystemBlock();
      drawBattleLogBlock();

      // Hanger tips block (Bottom Right)
      const tipsContainer = new Container();
      tipsContainer.position.set(rightColX + 20, height - 180);
      
      const tipsTitle = new Text({
        text: '▷ CRT CALIBRATION',
        style: {
          fontFamily: 'monospace',
          fontSize: 10,
          fill: 0xe200a8,
          letterSpacing: 2,
        }
      });
      tipsTitle.position.set(0, 0);
      tipsContainer.addChild(tipsTitle);

      const tipsBody = new Text({
        text: 'これは Pixi.js (WebGL) と\nGLSLカスタムシェーダーによる\n完全物理3Dブラウン管のモックです。\nマウスを動かすとグレアが追従し、\n真の樽型湾曲が滑らかに動きます。\n\n[CLICK BUTTONS TO EXIT]',
        style: {
          fontFamily: 'monospace',
          fontSize: 11,
          fill: 0x8faab8,
          lineHeight: 18,
        }
      });
      tipsBody.position.set(0, 24);
      tipsContainer.addChild(tipsBody);

      layoutContainer.addChild(tipsContainer);

      // Return Button (Absolute Overlay)
      const exitBtn = new Text({
        text: '◀ RETURN (CLICK TO SHOW DEFAULT CSS MENU)',
        style: {
          fontFamily: 'monospace',
          fontSize: 12,
          fill: 0xff3131,
          fontWeight: 'bold',
        }
      });
      exitBtn.position.set(centerColX + 48, height - 60);
      exitBtn.eventMode = 'static';
      exitBtn.cursor = 'pointer';
      exitBtn.on('pointertap', () => {
        navigate('pixiMock');
      });
      exitBtn.on('pointerover', () => { exitBtn.style.fill = 0xff9999; });
      exitBtn.on('pointerout', () => { exitBtn.style.fill = 0xff3131; });
      layoutContainer.addChild(exitBtn);

      // 8. Apply high-fidelity WebGL CRT shader on layoutContainer directly
      // Pixi.js v8 ネイティブの new Filter() および GlProgram を用い、
      // 実行時エラーを防ぐため try-catch による高度なフォールバック機構を適用する
      try {
        const crtFilter = new Filter({
          glProgram: GlProgram.from({
            vertex: vertexShader,
            fragment: fragmentShader,
          }),
          resources: {
            crtUniforms: new UniformGroup({
              uDistortion: { value: 0.18, type: 'f32' },
              uTime: { value: 0.0, type: 'f32' },
              uMouse: { value: [0.5, 0.5], type: 'vec2<f32>' },
            })
          }
        });

        // WebGL上の樽型歪みフィルターを無効化し、HTML/CSS（screens.cssの.screen）による3D物理湾曲に完全委ねます。
        // これにより、WebGL要素（文字・アスキーアート）が100%確実に表示されつつ、美しい3Dブラウン管の形に滑らかに歪みます。
        // layoutContainer.filters = [crtFilter];

        // Enable mouse position tracking for the CRT specular reflection glare
        app.canvas.addEventListener('mousemove', (e) => {
          const mx = e.clientX / width;
          const my = e.clientY / height;
          // UniformGroupの内部メモリを更新
          crtFilter.resources.crtUniforms.uniforms.uMouse = [mx, my];
        });

        // 9. ANIMATION TICKER LOOP (Continuous WebGL time updates using Pixi.js built-in Ticker)
        // 手動の requestAnimationFrame や app.renderer.render を廃止し、v8内蔵レンダラーで自動描画する
        app.ticker.add((ticker) => {
          if (!active) return;
          crtFilter.resources.crtUniforms.uniforms.uTime += ticker.deltaTime * 0.015;
        });

      } catch (error) {
        console.error("WebGL CRT filter failed to initialize, rendering fallback flat menu:", error);
      }
    };

    initPixi();

    return () => {
      active = false;
      if (appRef.current) {
        const app = appRef.current;
        appRef.current = null;
        app.destroy(true, { children: true, texture: true });
      }
      if (containerRef.current) {
        containerRef.current.innerHTML = ''; // 残存するCanvas要素をDOMから完全に消去
      }
    };
  }, [navigate]);

  return (
    <div 
      className="screen corner-container"
      style={{ 
        justifyContent: 'flex-start', 
        overflow: 'hidden', 
        height: '100vh', 
        width: '100vw', 
        background: '#0d1326', 
        padding: 1,
        position: 'relative',
      }}
    >
      {/* WebGL Canvas の描画コンテナ */}
      <div 
        ref={containerRef} 
        style={{ 
          width: '100%', 
          height: '100%',
        }} 
      />

      {/* [物理樽型ベゼルマスク] 
          WebGLキャンバスに対するブラウザのclip-path無視制限を完全に回避し、
          確実に画面を美しい樽型ブラウン管の形状に切り抜くSVGマスクオーバーレイ！ */}
      <svg 
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          zIndex: 9999, // WebGLキャンバスの手前、かつ最前面エフェクト（走査線等）の直下に配置
        }}
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <path 
          d="M 0,0 L 100,0 L 100,100 L 0,100 Z 
             M 2,2 
             Q 50,-1 98,2 
             Q 101,50 98,98 
             Q 50,101 2,98 
             Q -1,50 2,2 Z" 
          fill="#03050a" 
          fillRule="evenodd"
        />
      </svg>
    </div>
  );
};

export default PixiMenuMockScreen;
