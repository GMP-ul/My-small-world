AFRAME.registerComponent('follow-camera', {

    schema: {
        target: { type: 'selector' },
        smoothness: { type: 'number', default: 6 }
    },

    init: function () {
        this.distance = 6;
        this.current = 6;
        this.pitch = 0.45;
        this.yaw = 0;
        this.ball = new THREE.Vector3();
        this.direction = new THREE.Vector3();
        this.house = new THREE.Vector3(19.3, 4, 14.4);
        this.ray = new THREE.Raycaster();

        window.addEventListener('mousemove', (e) => {
            if (!document.pointerLockElement) return;
            const movement = this.data.target.components['ball-movement'];
            movement.heading -= e.movementX * 0.003;
            this.pitch = THREE.MathUtils.clamp(
                this.pitch + e.movementY * 0.003, 0.05, 1.3);
        });

        window.addEventListener('wheel', (e) => {
            if (!document.pointerLockElement) return;
            e.preventDefault();
            this.distance = THREE.MathUtils.clamp(
                this.distance + e.deltaY * 0.01, 2, 12);
        }, { passive: false });
    },

    tick: function (time, delta) {
        const camera = this.el.object3D;

        if (!window.gameStarted) {
            const angle = time * 0.00015;
            camera.position.set(
                this.house.x + Math.sin(angle) * 16, 9,
                this.house.z + Math.cos(angle) * 16);
            camera.lookAt(this.house);
            camera.rotateY(Math.PI);
            return;
        }

        const target = this.data.target;
        const movement = target && target.components['ball-movement'];
        if (!movement) return;

        const alpha = 1 - Math.exp(-this.data.smoothness * delta / 1000);
        const diff = movement.heading - this.yaw;
        this.yaw += Math.atan2(Math.sin(diff), Math.cos(diff)) * alpha;

        const size = movement.size;
        const reach = this.distance * size;

        target.object3D.getWorldPosition(this.ball);
        this.ball.y += 0.3 * size;

        this.direction.set(
            Math.sin(this.yaw) * Math.cos(this.pitch),
            Math.sin(this.pitch),
            Math.cos(this.yaw) * Math.cos(this.pitch));

        const objects = Array.from(
            document.querySelectorAll('.obstacle, .groundable'))
            .map(el => el.object3D);
        this.ray.set(this.ball, this.direction);
        this.ray.far = reach + 0.3 * size;
        const hit = this.ray.intersectObjects(objects, true)[0];
        const allowed = hit ? Math.max(hit.distance - 0.3 * size, 0.1) : reach;

        if (allowed < this.current) this.current = allowed;
        else this.current += (allowed - this.current) * alpha;

        camera.position.copy(this.ball)
            .addScaledVector(this.direction, this.current);
        camera.lookAt(this.ball);
        camera.rotateY(Math.PI);
    }
});