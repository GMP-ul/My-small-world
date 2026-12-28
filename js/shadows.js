AFRAME.registerComponent('shadow-all', {
    init: function () {
        const apply = () => this.el.object3D.traverse(node => {
            if (!node.isMesh) return;
            if (node.el && node.el.tagName === 'A-SKY') return;
            node.castShadow = true;
            node.receiveShadow = true;
        });
        this.el.addEventListener('loaded', apply);
        this.el.addEventListener('model-loaded', apply);
    }
});