/**
 * AURORA Online Store - Next-Level Animated Aurora Borealis & Nebula Canvas Engine
 * Renders smooth flowing glowing organic aurora gradients and shimmering stardust particles.
 */

class AuroraCanvas {
    constructor(canvasId = 'aurora-canvas') {
        this.canvas = document.getElementById(canvasId);
        if (!this.canvas) return;

        this.ctx = this.canvas.getContext('2d');
        this.width = 0;
        this.height = 0;
        this.particles = [];
        this.particleCount = 65;
        this.mouse = { x: -1000, y: -1000, radius: 180 };
        this.time = 0;

        this.init();
        this.animate();
        this.bindEvents();
    }

    init() {
        this.resize();
        this.createParticles();
    }

    resize() {
        this.width = this.canvas.width = window.innerWidth;
        this.height = this.canvas.height = window.innerHeight;
    }

    createParticles() {
        this.particles = [];
        for (let i = 0; i < this.particleCount; i++) {
            this.particles.push({
                x: Math.random() * this.width,
                y: Math.random() * this.height,
                size: Math.random() * 2.2 + 0.6,
                baseAlpha: Math.random() * 0.7 + 0.2,
                alpha: Math.random() * 0.7 + 0.2,
                vx: (Math.random() - 0.5) * 0.4,
                vy: (Math.random() - 0.5) * 0.4,
                color: this.getRandomAuroraColor(),
                twinkleSpeed: Math.random() * 0.02 + 0.005,
                twinkleOffset: Math.random() * Math.PI * 2
            });
        }
    }

    getRandomAuroraColor() {
        const colors = [
            'rgba(0, 242, 254, ',   // Neon Cyan
            'rgba(79, 172, 254, ',  // Electric Blue
            'rgba(157, 78, 221, ',  // Aurora Purple
            'rgba(0, 255, 200, ',   // Aurora Green-Cyan
            'rgba(255, 75, 145, '   // Nebula Pink
        ];
        return colors[Math.floor(Math.random() * colors.length)];
    }

    bindEvents() {
        window.addEventListener('resize', () => {
            this.resize();
            this.createParticles();
        });

        window.addEventListener('mousemove', (e) => {
            this.mouse.x = e.clientX;
            this.mouse.y = e.clientY;
        });

        window.addEventListener('mouseleave', () => {
            this.mouse.x = -1000;
            this.mouse.y = -1000;
        });
    }

    drawAuroraBlobs() {
        this.time += 0.003;
        const ctx = this.ctx;

        // Base Dark Background
        ctx.fillStyle = '#06070a';
        ctx.fillRect(0, 0, this.width, this.height);

        // Blob 1: Cyan Glow (Top Left Floating)
        const x1 = this.width * 0.25 + Math.sin(this.time * 0.8) * (this.width * 0.15);
        const y1 = this.height * 0.25 + Math.cos(this.time * 0.7) * (this.height * 0.15);
        const rad1 = Math.max(this.width, this.height) * 0.45;
        const grad1 = ctx.createRadialGradient(x1, y1, 0, x1, y1, rad1);
        grad1.addColorStop(0, 'rgba(0, 242, 254, 0.12)');
        grad1.addColorStop(0.5, 'rgba(79, 172, 254, 0.05)');
        grad1.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad1;
        ctx.fillRect(0, 0, this.width, this.height);

        // Blob 2: Deep Violet / Purple Glow (Right Center Floating)
        const x2 = this.width * 0.75 + Math.cos(this.time * 0.6) * (this.width * 0.18);
        const y2 = this.height * 0.45 + Math.sin(this.time * 0.9) * (this.height * 0.2);
        const rad2 = Math.max(this.width, this.height) * 0.5;
        const grad2 = ctx.createRadialGradient(x2, y2, 0, x2, y2, rad2);
        grad2.addColorStop(0, 'rgba(157, 78, 221, 0.14)');
        grad2.addColorStop(0.6, 'rgba(114, 9, 183, 0.04)');
        grad2.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad2;
        ctx.fillRect(0, 0, this.width, this.height);

        // Blob 3: Emerald / Turquoise Glow (Bottom Floating)
        const x3 = this.width * 0.45 + Math.sin(this.time * 0.5) * (this.width * 0.2);
        const y3 = this.height * 0.8 + Math.cos(this.time * 0.6) * (this.height * 0.15);
        const rad3 = Math.max(this.width, this.height) * 0.4;
        const grad3 = ctx.createRadialGradient(x3, y3, 0, x3, y3, rad3);
        grad3.addColorStop(0, 'rgba(0, 255, 170, 0.09)');
        grad3.addColorStop(0.5, 'rgba(0, 242, 254, 0.03)');
        grad3.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad3;
        ctx.fillRect(0, 0, this.width, this.height);

        // Interactive Mouse Glow (Subtle cursor flashlight)
        if (this.mouse.x > 0 && this.mouse.y > 0) {
            const mouseGrad = ctx.createRadialGradient(
                this.mouse.x, this.mouse.y, 0,
                this.mouse.x, this.mouse.y, 250
            );
            mouseGrad.addColorStop(0, 'rgba(0, 242, 254, 0.08)');
            mouseGrad.addColorStop(0.5, 'rgba(157, 78, 221, 0.03)');
            mouseGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = mouseGrad;
            ctx.fillRect(0, 0, this.width, this.height);
        }
    }

    drawParticles() {
        const ctx = this.ctx;

        for (let i = 0; i < this.particles.length; i++) {
            const p = this.particles[i];

            // Movement
            p.x += p.vx;
            p.y += p.vy;

            // Wrap edges
            if (p.x < 0) p.x = this.width;
            if (p.x > this.width) p.x = 0;
            if (p.y < 0) p.y = this.height;
            if (p.y > this.height) p.y = 0;

            // Mouse proximity interaction (subtle push)
            const dx = this.mouse.x - p.x;
            const dy = this.mouse.y - p.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < this.mouse.radius) {
                const force = (this.mouse.radius - dist) / this.mouse.radius;
                p.x -= (dx / dist) * force * 1.5;
                p.y -= (dy / dist) * force * 1.5;
            }

            // Shimmer / Twinkle effect
            const alpha = p.baseAlpha + Math.sin(this.time * 5 + p.twinkleOffset) * 0.3;
            const finalAlpha = Math.max(0.1, Math.min(0.9, alpha));

            // Draw particle glow
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fillStyle = p.color + finalAlpha + ')';
            ctx.shadowColor = p.color + '0.8)';
            ctx.shadowBlur = 8;
            ctx.fill();

            // Connect nearby stars with subtle ethereal lines
            for (let j = i + 1; j < this.particles.length; j++) {
                const p2 = this.particles[j];
                const pdist = Math.hypot(p.x - p2.x, p.y - p2.y);
                if (pdist < 110) {
                    const lineAlpha = (1 - pdist / 110) * 0.12;
                    ctx.beginPath();
                    ctx.moveTo(p.x, p.y);
                    ctx.lineTo(p2.x, p2.y);
                    ctx.strokeStyle = `rgba(0, 242, 254, ${lineAlpha})`;
                    ctx.lineWidth = 0.6;
                    ctx.stroke();
                }
            }
        }
        ctx.shadowBlur = 0;
    }

    animate() {
        this.ctx.clearRect(0, 0, this.width, this.height);
        this.drawAuroraBlobs();
        this.drawParticles();
        requestAnimationFrame(() => this.animate());
    }
}

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => {
    window.auroraCanvasEngine = new AuroraCanvas('aurora-canvas');
});
