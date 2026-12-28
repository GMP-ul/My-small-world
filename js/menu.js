AFRAME.registerComponent('game-menu', {

    init: function () {
        window.gameStarted = false;

        this.music = new Audio('assets/sounds/the_Lobotomy.mp3');
        this.music.loop = true;
        this.music.volume = 0.4;

        document.body.insertAdjacentHTML('beforeend', `
        <style>
            #menu { position: fixed; inset: 0; z-index: 10000; color: #ddd;
                font-family: Georgia, serif;
                background: linear-gradient(90deg, #000d 20%, #0003); }
            #menu [hidden] { display: none !important; }
            #menu h1 { position: absolute; top: 6vh; left: 6vw; margin: 0;
                font-size: clamp(30px, 5vw, 60px); }
            #menu nav { position: absolute; top: 38vh; left: 6vw; }
            #menu button { display: block; margin: 8px 0; padding: 8px 40px 8px 0;
                border: 0; background: none; color: inherit; cursor: pointer;
                font: 24px Georgia, serif; text-align: left;
                text-transform: uppercase; transition: 0.25s; }
            #menu button:hover { transform: translateX(20px); color: #fff;
                background: linear-gradient(90deg, #fff3, transparent); }

            #page { position: absolute; inset: 0; background: #000d; }
            #side { position: absolute; top: 25vh; left: 5vw; width: 28vw;
                text-align: center; line-height: 1.6; }
            #content { position: absolute; top: 8vh; bottom: 8vh; right: 5vw;
                width: 55vw; overflow: auto; }
            #menu h3 { margin: 24px 0 8px; padding-bottom: 6px;
                border-bottom: 1px solid #555; font-weight: normal;
                text-transform: uppercase; }
            .row { display: flex; justify-content: space-between;
                align-items: center; gap: 24px; padding: 12px 20px; }
            .row input[type=range] { width: 55%; accent-color: #ddd; }
            .keys { display: flex; gap: 12px; }
            #menu kbd { min-width: 36px; padding: 6px 10px; text-align: center;
                border: 1px solid #aaa; border-radius: 4px; }
            #back { position: absolute; bottom: 6vh; left: 8vw; }

            #level { position: fixed; left: 24px; bottom: 20px; z-index: 9999;
                color: #ddd; font: 32px Georgia, serif; pointer-events: none; }
        </style>

        <div id="level" hidden></div>

        <div id="menu">
            <div id="main">
                <h1>SMALLER THAN BEFORE</h1>
                <nav>
                    <button id="play">Start the Game</button>
                    <button data-page="how">How to Play</button>
                    <button data-page="options">Options</button>
                    <button id="quit" hidden>Quit to Title</button>
                </nav>
            </div>

            <div id="page" hidden>
                <div id="side">
                    <h2 id="heading"></h2>
                    <p id="about"></p>
                </div>

                <div id="content">
                    <div id="how">
                        <h3>Movement</h3>
                        <div class="row">Move forward <span class="keys"><kbd>W</kbd></span></div>
                        <div class="row">Forward and turn left <span class="keys"><kbd>A</kbd></span></div>
                        <div class="row">Forward and turn right <span class="keys"><kbd>D</kbd></span></div>
                        <div class="row">Turn around <span class="keys"><kbd>S</kbd></span></div>
                        <div class="row">Jump <span class="keys"><kbd>Space</kbd></span></div>
                        <h3>Mouse</h3>
                        <div class="row">Look around <span class="keys"><kbd>Move</kbd></span></div>
                        <div class="row">Zoom <span class="keys"><kbd>Scroll</kbd></span></div>
                        <div class="row">Pause <span class="keys"><kbd>Click</kbd><kbd>Esc</kbd></span></div>
                    </div>

                    <div id="options">
                        <h3>Sound</h3>
                        <label class="row">Music volume
                            <input id="musicVol" type="range" min="0" max="100" value="40">
                            <output>40%</output></label>
                        <label class="row">Effects volume
                            <input id="soundVol" type="range" min="0" max="100" value="60">
                            <output>60%</output></label>
                        <h3>Video</h3>
                        <label class="row">Full screen
                            <input id="full" type="checkbox"></label>
                    </div>
                </div>

                <button id="back">Back</button>
            </div>
        </div>`);

        const $ = id => document.getElementById(id);
        const menu = $('menu');
        this.levelText = $('level');

        const text = {
            how: ['HOW TO PLAY', 'Reach the goal box. Each time you do, you become smaller, slower and weaker.'],
            options: ['SETTINGS', 'Adjust the sound and screen.']
        };

        const showPage = name => {
            $('main').hidden = !!name;
            $('page').hidden = !name;
            if (!name) return;
            $('how').hidden = name !== 'how';
            $('options').hidden = name !== 'options';
            [$('heading').textContent, $('about').textContent] = text[name];
        };

        menu.querySelectorAll('[data-page]').forEach(button => {
            button.onclick = () => showPage(button.dataset.page);
        });
        $('back').onclick = () => showPage();
        $('quit').onclick = () => location.reload();
        $('play').onclick = () => {
            const lock = document.body.requestPointerLock();
            if (lock) lock.catch(() => {});
        };

        const slider = (id, apply) => {
            $(id).oninput = e => {
                apply(e.target.value / 100);
                e.target.nextElementSibling.textContent = e.target.value + '%';
            };
        };
        slider('musicVol', v => this.music.volume = v);
        slider('soundVol', v => this.el.components.horror.sound.volume = v);

        $('full').onchange = e => {
            if (e.target.checked) document.documentElement.requestFullscreen();
            else document.exitFullscreen();
        };
        document.addEventListener('fullscreenchange', () => {
            $('full').checked = !!document.fullscreenElement;
        });

        window.addEventListener('pointerdown', () => {
            this.music.play().catch(e => console.log('MUSIC ERROR:', e.message));
        });

        document.addEventListener('pointerlockchange', () => {
            const playing = !!document.pointerLockElement;
            menu.style.display = playing ? 'none' : 'block';

            if (playing) {
                window.gameStarted = true;
            } else {
                showPage();
                $('play').textContent = 'Resume';
                $('quit').hidden = false;
                document.querySelector('#player')
                    .components['ball-movement'].keys = {};
            }
        });

        window.addEventListener('mousedown', () => {
            if (document.pointerLockElement) document.exitPointerLock();
        });

        window.addEventListener('keydown', e => {
            if (!document.pointerLockElement) e.stopImmediatePropagation();
        }, true);
    },

    tock: function () {
        const fog = this.el.object3D.fog;
        if (!window.gameStarted && fog) {
            fog.near = 12;
            fog.far = 35;
        }

        const ball = document.querySelector('#player').components['ball-movement'];
        if (!ball) return;

        this.levelText.hidden = !window.gameStarted;
        this.levelText.textContent =
            'LEVEL ' + Math.round(Math.log(ball.size) / Math.log(0.9));
    }
});