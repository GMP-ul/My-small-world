AFRAME.registerComponent('horror', {

    schema: {
        clear: { type: 'number', default: 3 },
        fade: { type: 'number', default: 14 }
    },

    init: function () {
        this.ball = new THREE.Vector3();
        this.eye = new THREE.Vector3();

        this.sound = new Audio('assets/sounds/slide.mp3');
        this.sound.loop = true;
        this.sound.volume = 0.6;

        this.lantern = new THREE.PointLight(0xffa04d, 1, 9, 2);
        this.el.object3D.add(this.lantern);
    },

    tick: function (time) {
        const player = document.querySelector('#player');
        const camera = this.el.camera;
        const movement = player && player.components['ball-movement'];
        if (!movement || !camera) return;

        player.object3D.getWorldPosition(this.ball);

        const keys = movement.keys;
        const rolling = movement.isGrounded &&
            (keys.KeyW || keys.KeyA || keys.KeyD);

        if (rolling && this.sound.paused) {
            this.sound.play().catch(() => {});
        } else if (!rolling && !this.sound.paused) {
            this.sound.pause();
        }

        // player light
        this.lantern.position.copy(this.ball);
        this.lantern.position.y += 1.2;
        this.lantern.intensity = 1 + Math.sin(time * 0.012) * 0.15
            + Math.random() * 0.15;

        // Fog
        const fog = this.el.object3D.fog;
        if (fog) {
            const distance = camera.getWorldPosition(this.eye)
                .distanceTo(this.ball);
            fog.near = distance + this.data.clear;
            fog.far = distance + this.data.fade;
        }
    }
});