const WavePhysics = {
    g: 9.81,
    
    calculateWaveSpeed: function(depth) {
        if (depth <= 0) return 0;
        return Math.sqrt(this.g * depth);
    },
    
    calculateDeepWaterSpeed: function(wavelength) {
        return Math.sqrt((this.g * wavelength) / (2 * Math.PI));
    },
    
    snellRefraction: function(incidentAngle, depth1, depth2) {
        const clampedAngle = Math.max(0, Math.min(90, incidentAngle));
        
        const c1 = this.calculateWaveSpeed(depth1);
        const c2 = this.calculateWaveSpeed(depth2);
        
        if (c1 === 0 || c2 === 0) {
            return {
                refractedAngle: 90,
                reflectionCoefficient: 1,
                transmissionCoefficient: 0,
                isTotalReflection: true,
                criticalAngle: 0
            };
        }
        
        const sinTheta1 = Math.sin(clampedAngle * Math.PI / 180);
        const sinTheta2 = (c2 / c1) * sinTheta1;
        
        let criticalAngle = null;
        if (c1 < c2) {
            criticalAngle = Math.asin(c1 / c2) * 180 / Math.PI;
        }
        
        if (Math.abs(sinTheta2) >= 1) {
            return {
                refractedAngle: 90,
                reflectionCoefficient: 1,
                transmissionCoefficient: 0,
                isTotalReflection: true,
                criticalAngle: criticalAngle
            };
        }
        
        const refractedAngle = Math.asin(sinTheta2) * 180 / Math.PI;
        
        const theta1 = clampedAngle * Math.PI / 180;
        const theta2 = refractedAngle * Math.PI / 180;
        
        const cosTheta1 = Math.cos(theta1);
        const cosTheta2 = Math.cos(theta2);
        
        let reflectionCoefficient;
        if (c1 * cosTheta1 + c2 * cosTheta2 === 0) {
            reflectionCoefficient = 1;
        } else {
            reflectionCoefficient = Math.abs((c1 * cosTheta1 - c2 * cosTheta2) / (c1 * cosTheta1 + c2 * cosTheta2));
        }
        const transmissionCoefficient = Math.sqrt(Math.max(0, 1 - reflectionCoefficient * reflectionCoefficient));
        
        return {
            refractedAngle: refractedAngle,
            reflectionCoefficient: reflectionCoefficient,
            transmissionCoefficient: transmissionCoefficient,
            isTotalReflection: false,
            criticalAngle: criticalAngle
        };
    },
    
    calculateDiffractionFactor: function(distanceFromGap, gapWidth, wavelength) {
        if (distanceFromGap <= 0) return 1;
        
        const normalizedDist = distanceFromGap / gapWidth;
        
        if (gapWidth < wavelength / 2) {
            return 0.3 + 0.7 * Math.exp(-normalizedDist * 2);
        } else if (gapWidth < wavelength) {
            return 0.5 + 0.5 * Math.exp(-normalizedDist * 1.5);
        } else {
            return 0.7 + 0.3 * Math.exp(-normalizedDist);
        }
    },
    
    calculateHarborDiffraction: function(x, y, harborX, harborY, harborRadius) {
        const distance = Math.sqrt(Math.pow(x - harborX, 2) + Math.pow(y - harborY, 2));
        
        if (distance < harborRadius * 0.5) {
            return 0.3;
        } else if (distance < harborRadius) {
            const t = (distance - harborRadius * 0.5) / (harborRadius * 0.5);
            return 0.3 + t * 0.7;
        } else {
            return 1;
        }
    },
    
    calculateShoalingCoefficient: function(depth, period) {
        const L0 = (this.g * period * period) / (2 * Math.PI);
        const L = this.calculateWavelength(depth, period);
        
        const Cg0 = L0 / (2 * period);
        const Cg = this.calculateGroupVelocity(depth, period);
        
        return Math.sqrt(Cg0 / Cg);
    },
    
    calculateWavelength: function(depth, period) {
        const L0 = (this.g * period * period) / (2 * Math.PI);
        
        let L = L0;
        for (let i = 0; i < 20; i++) {
            const k = 2 * Math.PI / L;
            const tanhKD = Math.tanh(k * depth);
            const newL = (this.g * period * period / (2 * Math.PI)) * tanhKD;
            if (Math.abs(newL - L) < 0.001) break;
            L = newL;
        }
        return L;
    },
    
    calculateGroupVelocity: function(depth, period) {
        const L = this.calculateWavelength(depth, period);
        const k = 2 * Math.PI / L;
        const C = L / period;
        const n = 0.5 * (1 + (2 * k * depth) / Math.sinh(2 * k * depth));
        return C * n;
    },
    
    calculateWaveEnergy: function(amplitude, depth, period) {
        const rho = 1025;
        const Cg = this.calculateGroupVelocity(depth, period);
        return 0.5 * rho * this.g * amplitude * amplitude * Cg;
    },
    
    energyFluxConservation: function(amplitude1, depth1, period, amplitude2, depth2) {
        const E1 = this.calculateWaveEnergy(amplitude1, depth1, period);
        const E2 = this.calculateWaveEnergy(amplitude2, depth2, period);
        const tolerance = 0.15;
        return {
            energyIn: E1,
            energyOut: E2,
            ratio: E2 / E1,
            isConserved: Math.abs(E2 / E1 - 1) < tolerance
        };
    },
    
    breakingCriteria: function(amplitude, depth) {
        const breakingRatio = 0.78;
        return {
            isBreaking: amplitude > breakingRatio * depth,
            breakingRatio: amplitude / depth,
            maxBreakingAmplitude: breakingRatio * depth
        };
    },
    
    refractionIntensity: function(incidentAngle, depth1, depth2) {
        const result = this.snellRefraction(incidentAngle, depth1, depth2);
        const angleChange = Math.abs(result.refractedAngle - incidentAngle);
        
        let intensity = 'none';
        if (angleChange > 15) intensity = 'strong';
        else if (angleChange > 5) intensity = 'moderate';
        else if (angleChange > 0.5) intensity = 'weak';
        
        return {
            angleChange: angleChange,
            intensity: intensity,
            ...result
        };
    }
};

if (typeof module !== 'undefined' && module.exports) {
    module.exports = WavePhysics;
}
