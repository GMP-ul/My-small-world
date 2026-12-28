AFRAME.registerComponent('ball-movement', {

    init: function () {
        this.speed = 5;
        this.turnSpeed = 2;
        this.radius = 0.5;
        this.size = 1;
        this.heading = 0;
        this.velocityY = 0;
        this.gravity = -15;
        this.jumpForce = 8;
        this.isGrounded = false;
        this.ready = false;
        this.hasSpawned = false;

        this.cellSize = 2;
        this.grid = new Map();
        this.movers = [];              
        this.platform = null;             
        this.platformLast = new THREE.Vector3();
        this.platformNow = new THREE.Vector3();
        this.keys = {};
        this.rollAxis = new THREE.Vector3();
        this.closest = new THREE.Vector3();
        this.normal = new THREE.Vector3();

        window.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;
            if (e.code === 'KeyS' && !e.repeat) this.heading += Math.PI;
            if (e.code === 'Space') {
                e.preventDefault();
                if (this.isGrounded && !e.repeat) {
                    this.velocityY = this.jumpForce;
                    this.isGrounded = false;
                }
            }
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });
    },

    getTriangles: function (mesh, goal) {
        const points = mesh.geometry.attributes.position;
        const index = mesh.geometry.index;
        const count = index ? index.count : points.count;
        const items = [];

        for (let i = 0; i < count; i += 3) {
            const [a, b, c] = [0, 1, 2].map(k => new THREE.Vector3()
                .fromBufferAttribute(points, index ? index.getX(i + k) : i + k)
                .applyMatrix4(mesh.matrixWorld));
            items.push({ tri: new THREE.Triangle(a, b, c), goal, mesh });
        }
        return items;
    },

    prepareModels: function () {
        const models = Array.from(
            document.querySelectorAll('.obstacle, .groundable'));
        if (!models.every(m => m.getObject3D('mesh'))) return false;

        this.el.sceneEl.object3D.updateMatrixWorld(true);
        const s = this.cellSize;

        models.forEach(model => model.object3D.traverse(mesh => {
            if (!mesh.isMesh) return;
            [].concat(mesh.material).forEach(m => m.side = THREE.DoubleSide);

            if (model.classList.contains('moving')) {
                this.movers.push(mesh);
                return;
            }

            this.getTriangles(mesh, model.id === 'goalBox').forEach(item => {
                const { a, b, c } = item.tri;
                const x1 = Math.floor(Math.min(a.x, b.x, c.x) / s);
                const x2 = Math.floor(Math.max(a.x, b.x, c.x) / s);
                const z1 = Math.floor(Math.min(a.z, b.z, c.z) / s);
                const z2 = Math.floor(Math.max(a.z, b.z, c.z) / s);

                for (let x = x1; x <= x2; x++) {
                    for (let z = z1; z <= z2; z++) {
                        const key = x + ',' + z;
                        if (!this.grid.has(key)) this.grid.set(key, []);
                        this.grid.get(key).push(item);
                    }
                }
            });
        }));
        return true;
    },

    collide: function (position, movingItems) {
        const r = this.radius + 0.01;
        const s = this.cellSize;
        const items = movingItems.slice();
        let onGoal = false;

        for (let x = Math.floor((position.x - r) / s);
            x <= Math.floor((position.x + r) / s); x++) {
            for (let z = Math.floor((position.z - r) / s);
                z <= Math.floor((position.z + r) / s); z++) {
                for (const item of this.grid.get(x + ',' + z) || []) {
                    items.push(item);
                }
            }
        }

        for (const item of items) {
            item.tri.closestPointToPoint(position, this.closest);
            const distance = position.distanceTo(this.closest);
            if (distance >= r) continue;

            if (distance > 0.0001) {
                this.normal.subVectors(position, this.closest)
                    .divideScalar(distance);
            } else {
                item.tri.getNormal(this.normal);
            }

            if (this.normal.y > 0.6) {         
                position.y += (r - distance) / this.normal.y;
                if (this.velocityY <= 0) {
                    this.velocityY = 0;
                    this.isGrounded = true;
                    if (item.goal) onGoal = true;
                    if (this.movers.includes(item.mesh)) {
                        this.platform = item.mesh;
                    }
                }
            } else {                           
                position.addScaledVector(this.normal, r - distance);
                if (this.normal.y < -0.6 && this.velocityY > 0) {
                    this.velocityY = 0;
                }
            }
        }
        return onGoal;
    },

    faceBuilding: function () {
        const position = this.el.object3D.position;
        const building = document.querySelector('#mainBuilding').object3D.position;
        this.heading = Math.atan2(
            position.x - building.x, position.z - building.z);
    },

    spawn: function () {
        const position = this.el.object3D.position;
        position.copy(this.start);

        const ray = new THREE.Raycaster(
            new THREE.Vector3(position.x, position.y + 5, position.z),
            new THREE.Vector3(0, -1, 0));
        const objects = Array.from(document.querySelectorAll('.groundable'))
            .map(el => el.object3D);
        const hit = ray.intersectObjects(objects, true)[0];
        if (hit) position.y = hit.point.y + this.radius + 0.01;

        this.velocityY = 0;
        this.platform = null;
        this.hasSpawned = true;
        this.faceBuilding();
    },

    respawn: function () {
        this.size *= 0.9;
        this.radius = 0.5 * this.size;
        this.speed = 5 * Math.sqrt(this.size);
        this.jumpForce = 8 * Math.sqrt(this.size);
        this.el.object3D.scale.setScalar(this.size);
        this.spawn();
    },

    tick: function (time, delta) {
        const position = this.el.object3D.position;

        if (!this.ready) {
            this.ready = this.prepareModels();
            if (this.ready) {
                this.start = position.clone();
                this.spawn();
            }
            return;
        }

        const dt = Math.min(delta / 1000, 0.05);

        // move box
        if (this.platform) {
            this.platform.updateWorldMatrix(true, false);
            this.platformNow.setFromMatrixPosition(this.platform.matrixWorld);
            position.add(this.platformNow).sub(this.platformLast);
        }

        const movingItems = this.movers.flatMap(mesh => {
            mesh.updateWorldMatrix(true, false);
            return this.getTriangles(mesh, false);
        });

        if (this.keys.KeyA) this.heading += this.turnSpeed * dt;
        if (this.keys.KeyD) this.heading -= this.turnSpeed * dt;

        const moving = this.keys.KeyW || this.keys.KeyA || this.keys.KeyD;
        const speed = moving ? this.speed : 0;

        const fastest = speed + Math.abs(this.velocityY) - this.gravity * dt;
        const steps = Math.max(1,
            Math.ceil(fastest * dt / (this.radius * 0.4)));
        const h = dt / steps;

        this.isGrounded = false;
        this.platform = null;

        for (let i = 0; i < steps; i++) {
            this.velocityY += this.gravity * h;
            position.x -= Math.sin(this.heading) * speed * h;
            position.z -= Math.cos(this.heading) * speed * h;
            position.y += this.velocityY * h;

            if (this.collide(position, movingItems)) {
                this.respawn();
                return;
            }
        }

        if (this.platform) {
            this.platformLast.setFromMatrixPosition(this.platform.matrixWorld);
        }

        if (moving) {
            this.rollAxis.set(
                Math.cos(this.heading), 0, -Math.sin(this.heading));
            this.el.object3D.rotateOnWorldAxis(
                this.rollAxis, -speed * dt / this.radius);
        }

        if (position.y < -20) this.spawn();
    }
});