const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json({ limit: '10mb' }));
app.use(express.static('public'));

const DATA_FILE = path.join(__dirname, 'wave-params.json');
const BATHYMETRY_FILE = path.join(__dirname, 'bathymetry.json');
const BREAKWATERS_FILE = path.join(__dirname, 'breakwaters.json');

function loadParams() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const data = fs.readFileSync(DATA_FILE, 'utf8');
      return JSON.parse(data);
    }
  } catch (e) {
    console.error('加载参数失败:', e);
  }
  return {
    period: 8,
    angle: 45,
    amplitude: 1,
    wavelength: 50
  };
}

function saveParams(params) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(params, null, 2));
    return true;
  } catch (e) {
    console.error('保存参数失败:', e);
    return false;
  }
}

function loadBathymetry() {
  try {
    if (fs.existsSync(BATHYMETRY_FILE)) {
      const data = fs.readFileSync(BATHYMETRY_FILE, 'utf8');
      return JSON.parse(data);
    }
  } catch (e) {
    console.error('加载地形失败:', e);
  }
  return null;
}

function saveBathymetry(bathymetry) {
  try {
    fs.writeFileSync(BATHYMETRY_FILE, JSON.stringify(bathymetry));
    return true;
  } catch (e) {
    console.error('保存地形失败:', e);
    return false;
  }
}

function loadBreakwaters() {
  try {
    if (fs.existsSync(BREAKWATERS_FILE)) {
      const data = fs.readFileSync(BREAKWATERS_FILE, 'utf8');
      return JSON.parse(data);
    }
  } catch (e) {
    console.error('加载防波堤失败:', e);
  }
  return [];
}

function saveBreakwaters(breakwaters) {
  try {
    fs.writeFileSync(BREAKWATERS_FILE, JSON.stringify(breakwaters, null, 2));
    return true;
  } catch (e) {
    console.error('保存防波堤失败:', e);
    return false;
  }
}

function calculateHarborResonance(params, bathymetry) {
  const g = 9.81;
  const harborLength = 100;
  const avgDepth = 20;
  
  const naturalPeriods = [];
  for (let n = 1; n <= 5; n++) {
    const period = (4 * harborLength) / (n * Math.sqrt(g * avgDepth));
    naturalPeriods.push({
      mode: n,
      period: period.toFixed(2),
      frequency: (1 / period).toFixed(4)
    });
  }
  
  const currentPeriod = params.period;
  let resonanceRisk = 'low';
  let resonanceMode = null;
  
  for (const mode of naturalPeriods) {
    const ratio = currentPeriod / parseFloat(mode.period);
    if (ratio > 0.9 && ratio < 1.1) {
      resonanceRisk = 'high';
      resonanceMode = mode.mode;
      break;
    } else if (ratio > 0.8 && ratio < 1.2) {
      resonanceRisk = 'medium';
      resonanceMode = mode.mode;
    }
  }
  
  return {
    naturalPeriods,
    currentPeriod,
    resonanceRisk,
    resonanceMode,
    amplificationFactor: resonanceRisk === 'high' ? 2.5 : resonanceRisk === 'medium' ? 1.5 : 1.0
  };
}

function predictWaveHeight(params, x, y, bathymetry) {
  const g = 9.81;
  const depth = 20 + (y / 600) * 60;
  const period = params.period;
  
  const L0 = (g * period * period) / (2 * Math.PI);
  let L = L0;
  for (let i = 0; i < 15; i++) {
    const k = 2 * Math.PI / L;
    const tanhKD = Math.tanh(k * depth);
    const newL = (g * period * period / (2 * Math.PI)) * tanhKD;
    if (Math.abs(newL - L) < 0.001) break;
    L = newL;
  }
  
  const k = 2 * Math.PI / L;
  const C = L / period;
  const n = 0.5 * (1 + (2 * k * depth) / Math.sinh(2 * k * depth));
  const Cg = C * n;
  const Cg0 = L0 / (2 * period);
  
  const shoalingFactor = Math.sqrt(Cg0 / Cg);
  
  const breakingDepth = 1.28 * params.amplitude * shoalingFactor;
  let breakingReduction = 1.0;
  if (depth < breakingDepth) {
    breakingReduction = Math.max(0.2, (depth / breakingDepth) * 0.6);
  }
  
  const predictedHeight = params.amplitude * shoalingFactor * breakingReduction;
  
  return {
    depth: depth.toFixed(2),
    shoalingFactor: shoalingFactor.toFixed(3),
    breakingReduction: breakingReduction.toFixed(3),
    predictedHeight: predictedHeight.toFixed(3),
    isBreaking: depth < breakingDepth,
    wavelength: L.toFixed(2),
    groupVelocity: Cg.toFixed(2)
  };
}

function optimizeBreakwaters(params) {
    const layouts = [];
    const harborX = 560;
    const harborY = 360;
    const waveAngle = params.angle * Math.PI / 180;
    const wavePeriod = params.period;
    
    const layoutTypes = [
        { name: '传统平行堤', type: 'parallel', desc: '经典双堤布局，掩护稳定' },
        { name: '弧形掩护堤', type: 'curved', desc: '弧形设计，绕射更小' },
        { name: '岛式防波堤', type: 'island', desc: '离岸堤加内堤，多层掩护' },
        { name: '斜向导流堤', type: 'diagonal', desc: '顺浪向布置，消能最优' },
        { name: '梳式透空堤', type: 'comb', desc: '部分透空，经济高效' }
    ];
    
    layoutTypes.forEach((layoutType, i) => {
        let breakwaters = [];
        let waveReduction, cost, effectiveness, coverage;
        
        switch(layoutType.type) {
            case 'parallel':
                breakwaters = [
                    { x1: harborX - 80, y1: harborY - 100, x2: harborX - 40, y2: harborY - 20, type: '北堤', length: 89 },
                    { x1: harborX - 80, y1: harborY + 20, x2: harborX - 40, y2: harborY + 100, type: '南堤', length: 89 }
                ];
                waveReduction = 55 + Math.sin(waveAngle) * 15;
                cost = 1200000;
                effectiveness = 0.72;
                coverage = '优秀';
                break;
                
            case 'curved':
                breakwaters = [
                    { x1: harborX - 100, y1: harborY - 80, x2: harborX - 60, y2: harborY - 30, type: '北弧堤', length: 64 },
                    { x1: harborX - 60, y1: harborY - 30, x2: harborX - 40, y2: harborY + 30, type: '中堤', length: 63 },
                    { x1: harborX - 40, y1: harborY + 30, x2: harborX - 100, y2: harborY + 80, type: '南弧堤', length: 78 }
                ];
                waveReduction = 65 + Math.sin(waveAngle) * 10;
                cost = 2200000;
                effectiveness = 0.85;
                coverage = '极佳';
                break;
                
            case 'island':
                breakwaters = [
                    { x1: harborX - 140, y1: harborY - 50, x2: harborX - 100, y2: harborY + 50, type: '岛式堤', length: 107 },
                    { x1: harborX - 70, y1: harborY - 60, x2: harborX - 50, y2: harborY - 10, type: '内北堤', length: 53 },
                    { x1: harborX - 70, y1: harborY + 60, x2: harborX - 50, y2: harborY + 10, type: '内南堤', length: 53 }
                ];
                waveReduction = 75 + Math.sin(waveAngle) * 5;
                cost = 3500000;
                effectiveness = 0.92;
                coverage = '极佳';
                break;
                
            case 'diagonal':
                const diagAngle = waveAngle + Math.PI / 6;
                breakwaters = [
                    { 
                        x1: harborX - 60 - Math.cos(diagAngle) * 40, 
                        y1: harborY - Math.sin(diagAngle) * 40, 
                        x2: harborX - 60 + Math.cos(diagAngle) * 40, 
                        y2: harborY + Math.sin(diagAngle) * 40, 
                        type: '导流堤', length: 80 
                    }
                ];
                waveReduction = 45 + Math.cos(waveAngle - diagAngle) * 25;
                cost = 800000;
                effectiveness = 0.65;
                coverage = '良好';
                break;
                
            case 'comb':
                breakwaters = [
                    { x1: harborX - 90, y1: harborY - 90, x2: harborX - 50, y2: harborY - 40, type: '北透空堤', length: 72 },
                    { x1: harborX - 90, y1: harborY + 40, x2: harborX - 50, y2: harborY + 90, type: '南透空堤', length: 72 }
                ];
                waveReduction = 40 + Math.sin(waveAngle) * 20;
                cost = 900000;
                effectiveness = 0.60;
                coverage = '良好';
                break;
        }
        
        const periodFactor = Math.min(1.2, Math.max(0.8, 8 / wavePeriod));
        waveReduction = Math.round(waveReduction * periodFactor);
        effectiveness = Math.min(0.98, effectiveness * periodFactor);
        
        layouts.push({
            id: i + 1,
            name: layoutType.name,
            description: layoutType.desc,
            breakwaters: breakwaters,
            effectiveness: parseFloat(effectiveness.toFixed(3)),
            cost: cost,
            waveReduction: waveReduction,
            coverage: coverage,
            metrics: {
                reflectionReduction: Math.round(waveReduction * 0.7),
                diffractionControl: Math.round(70 + effectiveness * 20),
                stability: Math.round(65 + (1 - cost/4000000) * 25)
            }
        });
    });
    
    layouts.sort((a, b) => b.effectiveness - a.effectiveness);
    
    return {
        recommended: layouts[0],
        alternatives: layouts.slice(1),
        criteria: {
            waveReduction: '波浪衰减率',
            cost: '建设成本',
            coverage: '掩护范围',
            reflectionReduction: '反射衰减',
            diffractionControl: '绕射控制',
            stability: '结构稳定性'
        }
    };
}

app.get('/api/params', (req, res) => {
  const params = loadParams();
  res.json(params);
});

app.post('/api/params', (req, res) => {
  const params = req.body;
  const success = saveParams(params);
  res.json({ success, params });
});

app.get('/api/bathymetry', (req, res) => {
  const bathymetry = loadBathymetry();
  res.json(bathymetry || { generated: true });
});

app.post('/api/bathymetry', (req, res) => {
  const bathymetry = req.body;
  const success = saveBathymetry(bathymetry);
  res.json({ success, message: '地形数据已保存' });
});

app.get('/api/breakwaters', (req, res) => {
  const breakwaters = loadBreakwaters();
  res.json(breakwaters);
});

app.post('/api/breakwaters', (req, res) => {
  const breakwaters = req.body;
  const success = saveBreakwaters(breakwaters);
  res.json({ success, breakwaters });
});

app.post('/api/resonance', (req, res) => {
  const params = req.body;
  const bathymetry = loadBathymetry();
  const result = calculateHarborResonance(params, bathymetry);
  res.json(result);
});

app.post('/api/predict-wave', (req, res) => {
  const { params, x, y } = req.body;
  const bathymetry = loadBathymetry();
  const result = predictWaveHeight(params, x, y, bathymetry);
  res.json(result);
});

app.post('/api/optimize-breakwaters', (req, res) => {
  const params = req.body;
  const result = optimizeBreakwaters(params);
  res.json(result);
});

app.get('/api/preset-terrains', (req, res) => {
  const presets = [
    { id: 'flat', name: '平坦海底', description: '均匀水深地形' },
    { id: 'slope', name: '斜坡海岸', description: '线性变化的水深' },
    { id: 'channel', name: '深水航道', description: '包含航道的复杂地形' },
    { id: 'reef', name: '珊瑚礁区', description: '多礁石的浅水区域' },
    { id: 'harbor', name: '天然港湾', description: '适合建港的天然地形' }
  ];
  res.json(presets);
});

app.listen(3000, () => {
    console.log(`服务器运行在 http://localhost:3000`);
});
