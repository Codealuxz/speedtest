class SpeedTest {
    constructor() {
        this.baseUrl = window.location.origin;
        this.isRunning = false;
        this.config = {
            threads: 10,
            duration: 15,
            downloadSize: 10 * 1024 * 1024,
            uploadSize: 5 * 1024 * 1024
        };
        this.stats = {
            threads: 0,
            downloaded: 0,
            uploaded: 0,
            pingValues: []
        };
        this.maxSpeed = 1000; // 1 Gbps = 1000 Mbps
        this.initElements();
        this.createGaugeTicks();
        this.attachEventListeners();
        this.loadConfig();
    }

    initElements() {
        this.elements = {
            startBtn: document.getElementById('startBtn'),
            ping: document.getElementById('ping'),
            jitter: document.getElementById('jitter'),
            download: document.getElementById('download'),
            upload: document.getElementById('upload'),
            status: document.getElementById('status'),
            downloadNeedle: document.getElementById('download-needle'),
            uploadNeedle: document.getElementById('upload-needle'),
            downloadArc: document.getElementById('download-arc'),
            uploadArc: document.getElementById('upload-arc'),
            downloadSpeedometer: document.getElementById('download-speedometer'),
            uploadSpeedometer: document.getElementById('upload-speedometer')
        };
        this.arcLength = 251.2;
    }

    createGaugeTicks() {
        this.createTicksForGauge('download-ticks');
        this.createTicksForGauge('upload-ticks');
    }

    createTicksForGauge(containerId) {
        const container = document.getElementById(containerId);
        container.innerHTML = '';

        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 200 120');
        svg.style.position = 'absolute';
        svg.style.top = '0';
        svg.style.left = '0';
        svg.style.width = '100%';
        svg.style.height = '100%';
        svg.style.pointerEvents = 'none';

        const centerX = 100;
        const centerY = 110;
        const arcRadius = 110;

        for (let speed = 0; speed <= 1000; speed += 100) {
            const percentage = speed / this.maxSpeed;
            const angle = -180 + (180 * percentage);
            const angleRad = (angle * Math.PI) / 180;

            const isMajor = speed % 200 === 0;
            const tickLength = isMajor ? 12 : 8;

            const x1 = centerX + arcRadius * Math.cos(angleRad);
            const y1 = centerY + arcRadius * Math.sin(angleRad);

            const x2 = centerX + (arcRadius - tickLength) * Math.cos(angleRad);
            const y2 = centerY + (arcRadius - tickLength) * Math.sin(angleRad);

            const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            line.setAttribute('x1', x1);
            line.setAttribute('y1', y1);
            line.setAttribute('x2', x2);
            line.setAttribute('y2', y2);
            line.setAttribute('stroke', isMajor ? '#999999' : '#cccccc');
            line.setAttribute('stroke-width', '2');
            line.setAttribute('stroke-linecap', 'round');
            svg.appendChild(line);

            if (isMajor) {
                const labelRadius = arcRadius - 24;
                const labelX = centerX + labelRadius * Math.cos(angleRad);
                const labelY = centerY + labelRadius * Math.sin(angleRad);

                const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
                text.setAttribute('x', labelX);
                text.setAttribute('y', labelY);
                text.setAttribute('text-anchor', 'middle');
                text.setAttribute('dominant-baseline', 'middle');
                text.setAttribute('fill', '#666666');
                text.setAttribute('font-size', '10');
                text.setAttribute('font-weight', '600');
                text.textContent = speed;
                svg.appendChild(text);
            }
        }

        container.appendChild(svg);
    }

    attachEventListeners() {
        this.elements.startBtn.addEventListener('click', () => this.startTest());
    }

    async loadConfig() {
        try {
            const response = await fetch(`${this.baseUrl}/api/config`);
            const config = await response.json();
            this.config = { ...this.config, ...config };
        } catch (error) {
            console.error('Failed to load config:', error);
        }
    }

    updateStatus(message) {
        this.elements.status.textContent = message.toUpperCase();
    }

    updateMetric(element, value, decimals = 2) {
        element.textContent = value.toFixed(decimals);
    }

    updateNeedle(needleElement, value) {
        const percentage = Math.min(value / this.maxSpeed, 1);
        const angle = -90 + (180 * percentage);
        needleElement.style.transform = `rotate(${angle}deg)`;
    }

    updateArc(arcElement, value) {
        const percentage = Math.min(value / this.maxSpeed, 1);
        const offset = this.arcLength * (1 - percentage);
        arcElement.style.strokeDashoffset = offset;
    }

    async startTest() {
        if (this.isRunning) return;

        this.isRunning = true;
        this.elements.startBtn.disabled = true;
        this.elements.startBtn.textContent = 'Test en cours...';

        document.querySelector('.test-card').classList.add('visible');

        this.resetMetrics();

        try {
            await this.testPing();
            await this.testDownload();
            await this.testUpload();

            this.updateStatus('Test terminé');
        } catch (error) {
            this.updateStatus('Erreur: ' + error.message);
            console.error('Test error:', error);
        } finally {
            this.isRunning = false;
            this.elements.startBtn.disabled = false;
            this.elements.startBtn.textContent = 'Démarrer le test';
        }
    }

    resetMetrics() {
        this.elements.ping.textContent = '--';
        this.elements.jitter.textContent = '--';
        this.elements.download.textContent = '0';
        this.elements.upload.textContent = '0';
        this.updateNeedle(this.elements.downloadNeedle, 0);
        this.updateNeedle(this.elements.uploadNeedle, 0);
        this.updateArc(this.elements.downloadArc, 0);
        this.updateArc(this.elements.uploadArc, 0);
        this.stats = {
            threads: this.config.threads,
            downloaded: 0,
            uploaded: 0,
            pingValues: []
        };
    }

    async testPing() {
        this.updateStatus('Test de latence...');
        const pingCount = 10;
        const pings = [];

        for (let i = 0; i < pingCount; i++) {
            const start = performance.now();
            try {
                await fetch(`${this.baseUrl}/api/ping?t=${Date.now()}`, {
                    cache: 'no-cache'
                });
                const end = performance.now();
                const pingTime = end - start;
                pings.push(pingTime);
                this.stats.pingValues.push(pingTime);

                const avgPing = pings.reduce((a, b) => a + b, 0) / pings.length;
                this.updateMetric(this.elements.ping, avgPing);

                if (pings.length > 1) {
                    const jitter = this.calculateJitter(pings);
                    this.updateMetric(this.elements.jitter, jitter);
                }
            } catch (error) {
                console.error('Ping error:', error);
            }

            await this.sleep(100);
        }
    }

    calculateJitter(pings) {
        if (pings.length < 2) return 0;
        let totalDiff = 0;
        for (let i = 1; i < pings.length; i++) {
            totalDiff += Math.abs(pings[i] - pings[i - 1]);
        }
        return totalDiff / (pings.length - 1);
    }

    async testDownload() {
        this.updateStatus(`Test de téléchargement (${this.config.threads} threads)...`);
        this.elements.downloadSpeedometer.classList.add('testing');

        const startTime = performance.now();
        const duration = this.config.duration * 1000;
        let totalBytes = 0;

        const downloadPromises = [];

        for (let i = 0; i < this.config.threads; i++) {
            const promise = this.downloadThread(i, duration, (bytes) => {
                totalBytes += bytes;
                const elapsed = (performance.now() - startTime) / 1000;
                const mbps = (totalBytes * 8) / (elapsed * 1000000);
                this.updateMetric(this.elements.download, mbps);
                this.updateNeedle(this.elements.downloadNeedle, mbps);
                this.updateArc(this.elements.downloadArc, mbps);
            });
            downloadPromises.push(promise);
        }

        await Promise.all(downloadPromises);

        const totalTime = (performance.now() - startTime) / 1000;
        const finalMbps = (totalBytes * 8) / (totalTime * 1000000);
        this.updateMetric(this.elements.download, finalMbps);
        this.updateNeedle(this.elements.downloadNeedle, finalMbps);
        this.updateArc(this.elements.downloadArc, finalMbps);
        this.stats.downloaded = totalBytes;
        this.elements.downloadSpeedometer.classList.remove('testing');
    }

    async downloadThread(threadId, duration, onProgress) {
        const startTime = performance.now();
        let threadBytes = 0;

        while (performance.now() - startTime < duration) {
            try {
                const response = await fetch(
                    `${this.baseUrl}/api/download?size=${this.config.downloadSize}&t=${Date.now()}`,
                    { cache: 'no-cache' }
                );

                if (!response.ok) throw new Error('Download failed');

                const reader = response.body.getReader();

                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;

                    threadBytes += value.length;
                    onProgress(value.length);

                    if (performance.now() - startTime >= duration) {
                        reader.cancel();
                        break;
                    }
                }
            } catch (error) {
                console.error(`Download thread ${threadId} error:`, error);
                break;
            }
        }

        return threadBytes;
    }

    async testUpload() {
        this.updateStatus(`Test d'upload (${this.config.threads} threads)...`);
        this.elements.uploadSpeedometer.classList.add('testing');

        const startTime = performance.now();
        const duration = this.config.duration * 1000;
        const uploadStats = { totalBytes: 0 };

        const uploadPromises = [];

        const updateInterval = setInterval(() => {
            const elapsed = (performance.now() - startTime) / 1000;
            if (uploadStats.totalBytes > 0) {
                const mbps = (uploadStats.totalBytes * 8) / (elapsed * 1000000);
                this.updateMetric(this.elements.upload, mbps);
                this.updateNeedle(this.elements.uploadNeedle, mbps);
                this.updateArc(this.elements.uploadArc, mbps);
            }
        }, 200);

        for (let i = 0; i < this.config.threads; i++) {
            const promise = this.uploadThread(i, duration, uploadStats);
            uploadPromises.push(promise);
        }

        await Promise.all(uploadPromises);
        clearInterval(updateInterval);

        const totalTime = (performance.now() - startTime) / 1000;
        if (uploadStats.totalBytes > 0 && totalTime > 0) {
            const finalMbps = (uploadStats.totalBytes * 8) / (totalTime * 1000000);
            this.updateMetric(this.elements.upload, finalMbps);
            this.updateNeedle(this.elements.uploadNeedle, finalMbps);
            this.updateArc(this.elements.uploadArc, finalMbps);
        }
        this.stats.uploaded = uploadStats.totalBytes;
        this.elements.uploadSpeedometer.classList.remove('testing');
    }

    async uploadThread(threadId, duration, uploadStats) {
        const startTime = performance.now();
        let threadBytes = 0;

        while (performance.now() - startTime < duration) {
            try {
                const chunkSize = 65536;
                const numChunks = Math.ceil(this.config.uploadSize / chunkSize);
                const data = new Uint8Array(this.config.uploadSize);

                for (let i = 0; i < numChunks; i++) {
                    const offset = i * chunkSize;
                    const length = Math.min(chunkSize, this.config.uploadSize - offset);
                    const chunk = new Uint8Array(data.buffer, offset, length);
                    crypto.getRandomValues(chunk);
                }

                const dataSize = data.length;

                const response = await fetch(`${this.baseUrl}/api/upload`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/octet-stream',
                        'Content-Length': dataSize.toString()
                    },
                    body: data.buffer
                });

                if (!response.ok) {
                    const errorText = await response.text();
                    throw new Error(`Upload failed: ${response.status} - ${errorText}`);
                }

                const result = await response.json();

                const bytesUploaded = result.received || dataSize;
                threadBytes += bytesUploaded;
                uploadStats.totalBytes += bytesUploaded;

                if (performance.now() - startTime >= duration) {
                    break;
                }
            } catch (error) {
                await this.sleep(100);
            }
        }

        return threadBytes;
    }

    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new SpeedTest();
});
