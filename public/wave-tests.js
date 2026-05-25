class WaveTestSuite {
    constructor() {
        this.results = {};
        this.tolerance = 0.01;
    }
    
    assertEqual(actual, expected, testName, details = '') {
        const passed = Math.abs(actual - expected) < this.tolerance;
        return {
            name: testName,
            passed: passed,
            expected: expected.toFixed(4),
            actual: actual.toFixed(4),
            details: details
        };
    }
    
    assertTrue(condition, testName, details = '') {
        return {
            name: testName,
            passed: condition,
            expected: 'true',
            actual: condition ? 'true' : 'false',
            details: details
        };
    }
    
    assertRange(value, min, max, testName, details = '') {
        const passed = value >= min && value <= max;
        return {
            name: testName,
            passed: passed,
            expected: `[${min}, ${max}]`,
            actual: value.toFixed(4),
            details: details
        };
    }
}

const testSuite = new WaveTestSuite();

const testSuites = {
    snell: {
        name: '斯涅尔折射定律测试',
        icon: '🔵',
        tests: []
    },
    diffraction: {
        name: '波浪绕射因子测试',
        icon: '🌀',
        tests: []
    },
    energy: {
        name: '波能守恒测试',
        icon: '⚡',
        tests: []
    },
    shoaling: {
        name: '浅化系数与波浪速度测试',
        icon: '📊',
        tests: []
    },
    convergence: {
        name: '波长迭代收敛性测试',
        icon: '🎯',
        tests: []
    },
    robustness: {
        name: '算法健壮性与边界测试',
        icon: '🛡️',
        tests: []
    }
};

function runSnellLawTests() {
    const tests = [];
    
    tests.push(testSuite.assertEqual(
        WavePhysics.calculateWaveSpeed(10),
        Math.sqrt(9.81 * 10),
        '波速计算验证 - 10m水深'
    ));
    
    tests.push(testSuite.assertEqual(
        WavePhysics.calculateWaveSpeed(0),
        0,
        '波速计算验证 - 0m水深'
    ));
    
    tests.push(testSuite.assertTrue(
        WavePhysics.calculateWaveSpeed(-5) >= 0,
        '负水深波速非负性',
        '负水深时波速应返回0或有效值'
    ));
    
    const angles = [0, 15, 30, 45, 60, 75, 85];
    angles.forEach(angle => {
        const result = WavePhysics.snellRefraction(angle, 100, 10);
        tests.push(testSuite.assertRange(
            result.refractedAngle,
            0,
            90,
            `折射角范围验证 - 入射${angle}°`,
            `折射角应在[0,90]°之间，实际${result.refractedAngle.toFixed(2)}°`
        ));
    });
    
    const result1 = WavePhysics.snellRefraction(45, 100, 10);
    tests.push(testSuite.assertTrue(
        result1.refractedAngle < 45,
        '波浪向浅水折射 - 角度应减小',
        `入射角45°，折射角${result1.refractedAngle.toFixed(2)}°`
    ));
    
    const result2 = WavePhysics.snellRefraction(0, 100, 10);
    tests.push(testSuite.assertEqual(
        result2.refractedAngle,
        0,
        '垂直入射 - 角度不变',
        '垂直入射时折射角应为0°'
    ));
    
    const result3 = WavePhysics.snellRefraction(30, 50, 50);
    tests.push(testSuite.assertEqual(
        result3.refractedAngle,
        30,
        '等水深 - 无折射',
        '相同水深时折射角等于入射角'
    ));
    
    const result4 = WavePhysics.snellRefraction(30, 10, 100);
    tests.push(testSuite.assertTrue(
        result4.refractedAngle > 30,
        '波浪向深水折射 - 角度应增大',
        `入射角30°，折射角${result4.refractedAngle.toFixed(2)}°`
    ));
    
    const sinC = Math.sqrt(WavePhysics.calculateWaveSpeed(5) / WavePhysics.calculateWaveSpeed(50));
    const criticalAngle = Math.asin(sinC) * 180 / Math.PI;
    const result5 = WavePhysics.snellRefraction(criticalAngle + 10, 5, 50);
    tests.push(testSuite.assertTrue(
        result5.isTotalReflection,
        '全反射条件验证',
        `临界角${criticalAngle.toFixed(2)}°，入射${(criticalAngle + 10).toFixed(2)}°`
    ));
    
    tests.push(testSuite.assertEqual(
        result5.reflectionCoefficient,
        1,
        '全反射时反射系数 = 1',
        '发生全反射时所有能量都被反射'
    ));
    
    tests.push(testSuite.assertEqual(
        result5.transmissionCoefficient,
        0,
        '全反射时透射系数 = 0',
        '发生全反射时无能量透射'
    ));
    
    const result6 = WavePhysics.snellRefraction(criticalAngle - 5, 5, 50);
    tests.push(testSuite.assertTrue(
        !result6.isTotalReflection,
        '临界角以下无全反射',
        `临界角${criticalAngle.toFixed(2)}°，入射${(criticalAngle - 5).toFixed(2)}°`
    ));
    
    const result7 = WavePhysics.snellRefraction(30, 50, 10);
    tests.push(testSuite.assertRange(
        result7.reflectionCoefficient,
        0,
        1,
        '反射系数范围验证',
        '反射系数应在[0,1]之间'
    ));
    
    tests.push(testSuite.assertRange(
        result7.transmissionCoefficient,
        0,
        1,
        '透射系数范围验证',
        '透射系数应在[0,1]之间'
    ));
    
    const energySum = result7.reflectionCoefficient * result7.reflectionCoefficient + 
                      result7.transmissionCoefficient * result7.transmissionCoefficient;
    tests.push(testSuite.assertRange(
        energySum,
        0.99,
        1.01,
        '能量守恒验证',
        `R² + T² = ${energySum.toFixed(4)} ≈ 1`
    ));
    
    for (let d1 = 10; d1 <= 100; d1 += 30) {
        for (let d2 = 5; d2 <= 50; d2 += 15) {
            const r = WavePhysics.snellRefraction(30, d1, d2);
            const c1 = WavePhysics.calculateWaveSpeed(d1);
            const c2 = WavePhysics.calculateWaveSpeed(d2);
            if (!r.isTotalReflection && r.refractedAngle > 0) {
                const snellRatio = Math.sin(30 * Math.PI / 180) / Math.sin(r.refractedAngle * Math.PI / 180);
                const speedRatio = c1 / c2;
                tests.push(testSuite.assertRange(
                    Math.abs(snellRatio - speedRatio),
                    0,
                    0.05,
                    `斯涅尔比值验证 d1=${d1},d2=${d2}`,
                    `sinθ1/sinθ2=${snellRatio.toFixed(3)}, c1/c2=${speedRatio.toFixed(3)}`
                ));
            }
        }
    }
    
    const smallAngleResult = WavePhysics.snellRefraction(1, 100, 10);
    tests.push(testSuite.assertTrue(
        smallAngleResult.refractedAngle < 1 && smallAngleResult.refractedAngle >= 0,
        '小角度折射验证',
        `入射角1°，折射角${smallAngleResult.refractedAngle.toFixed(4)}°`
    ));
    
    testSuites.snell.tests = tests;
    return tests;
}

function runDiffractionTests() {
    const tests = [];
    
    tests.push(testSuite.assertEqual(
        WavePhysics.calculateDiffractionFactor(0, 100, 50),
        1,
        '开口处绕射因子 = 1',
        '在开口位置绕射因子应为1'
    ));
    
    tests.push(testSuite.assertTrue(
        WavePhysics.calculateDiffractionFactor(-10, 100, 50) > 0,
        '负距离参数有效性',
        '负距离应返回有效值'
    ));
    
    const factor1 = WavePhysics.calculateDiffractionFactor(50, 50, 100);
    tests.push(testSuite.assertTrue(
        factor1 < 1 && factor1 > 0.3,
        '窄口绕射衰减验证',
        `缝隙波长比0.5，因子${factor1.toFixed(3)}`
    ));
    
    const factor2 = WavePhysics.calculateDiffractionFactor(50, 200, 100);
    tests.push(testSuite.assertTrue(
        factor2 > factor1,
        '宽口绕射衰减更小',
        `宽口因子${factor2.toFixed(3)} > 窄口因子${factor1.toFixed(3)}`
    ));
    
    const nearFactor = WavePhysics.calculateDiffractionFactor(10, 100, 50);
    const farFactor = WavePhysics.calculateDiffractionFactor(100, 100, 50);
    tests.push(testSuite.assertTrue(
        nearFactor > farFactor,
        '距离越远绕射衰减越大',
        `近处${nearFactor.toFixed(3)} > 远处${farFactor.toFixed(3)}`
    ));
    
    for (let dist = 0; dist <= 200; dist += 20) {
        const f = WavePhysics.calculateDiffractionFactor(dist, 100, 50);
        tests.push(testSuite.assertRange(
            f,
            0,
            1,
            `绕射因子范围验证 dist=${dist}`,
            `Kd=${f.toFixed(3)}，应在[0,1]之间`
        ));
    }
    
    let monotonic = true;
    let prevF = WavePhysics.calculateDiffractionFactor(0, 100, 50);
    for (let dist = 10; dist <= 100; dist += 10) {
        const f = WavePhysics.calculateDiffractionFactor(dist, 100, 50);
        if (f > prevF + 0.001) {
            monotonic = false;
            break;
        }
        prevF = f;
    }
    tests.push(testSuite.assertTrue(
        monotonic,
        '绕射因子距离单调递减',
        '绕射因子应随距离增大而非递增'
    ));
    
    const harborFactor1 = WavePhysics.calculateHarborDiffraction(400, 300, 400, 300, 100);
    tests.push(testSuite.assertEqual(
        harborFactor1,
        0.3,
        '港口中心波浪遮蔽',
        '港口中心位置绕射因子应为0.3'
    ));
    
    const harborFactor2 = WavePhysics.calculateHarborDiffraction(600, 300, 400, 300, 100);
    tests.push(testSuite.assertEqual(
        harborFactor2,
        1,
        '港口外波浪无衰减',
        '超出港口范围绕射因子应为1'
    ));
    
    const entranceFactor = WavePhysics.calculateHarborDiffraction(470, 300, 400, 300, 100);
    tests.push(testSuite.assertRange(
        entranceFactor,
        0.3,
        1,
        '港口入口过渡区域',
        `入口处因子${entranceFactor.toFixed(3)}在[0.3,1]之间`
    ));
    
    for (let r = 0; r < 100; r += 10) {
        const f1 = WavePhysics.calculateHarborDiffraction(400 + r, 300, 400, 300, 100);
        const f2 = WavePhysics.calculateHarborDiffraction(400 + r + 10, 300, 400, 300, 100);
        if (r + 10 < 100) {
            tests.push(testSuite.assertTrue(
                f1 <= f2,
                `港口内单调递增验证 r=${r}`,
                `${f1.toFixed(3)} <= ${f2.toFixed(3)}`
            ));
        }
    }
    
    const tinyGapFactor = WavePhysics.calculateDiffractionFactor(20, 10, 100);
    const wideGapFactor = WavePhysics.calculateDiffractionFactor(20, 500, 100);
    tests.push(testSuite.assertTrue(
        wideGapFactor > tinyGapFactor,
        '开口宽度影响验证',
        `宽口${wideGapFactor.toFixed(3)} > 窄口${tinyGapFactor.toFixed(3)}`
    ));
    
    const shortWaveFactor = WavePhysics.calculateDiffractionFactor(50, 100, 20);
    const longWaveFactor = WavePhysics.calculateDiffractionFactor(50, 100, 200);
    tests.push(testSuite.assertTrue(
        longWaveFactor > shortWaveFactor,
        '长波绕射能力更强',
        `长波${longWaveFactor.toFixed(3)} > 短波${shortWaveFactor.toFixed(3)}`
    ));
    
    const boundaryTest = WavePhysics.calculateHarborDiffraction(500, 300, 400, 300, 100);
    tests.push(testSuite.assertRange(
        boundaryTest,
        0.99,
        1.01,
        '港口边界处因子 ≈ 1',
        `港口边界处Kd=${boundaryTest.toFixed(3)}`
    ));
    
    const testPositions = [
        {x: 350, y: 250}, {x: 350, y: 350},
        {x: 450, y: 250}, {x: 450, y: 350}
    ];
    testPositions.forEach(pos => {
        const f = WavePhysics.calculateHarborDiffraction(pos.x, pos.y, 400, 300, 100);
        tests.push(testSuite.assertRange(
            f,
            0.3,
            1,
            `港口内${pos.x},${pos.y}点范围`,
            `Kd=${f.toFixed(3)} ∈ [0.3,1]`
        ));
    });
    
    testSuites.diffraction.tests = tests;
    return tests;
}

function runEnergyConservationTests() {
    const tests = [];
    
    const energy1 = WavePhysics.calculateWaveEnergy(1, 50, 8);
    tests.push(testSuite.assertTrue(
        energy1 > 0,
        '波能为正值',
        `能量${energy1.toFixed(2)} W/m > 0`
    ));
    
    tests.push(testSuite.assertTrue(
        !isNaN(energy1) && isFinite(energy1),
        '波能有限性验证',
        '能量应为有限数值'
    ));
    
    const energy2x = WavePhysics.calculateWaveEnergy(2, 50, 8);
    tests.push(testSuite.assertEqual(
        energy2x / energy1,
        4,
        '波能与振幅平方成正比',
        `2倍振幅 → ${(energy2x/energy1).toFixed(2)}倍能量`
    ));
    
    const zeroAmpEnergy = WavePhysics.calculateWaveEnergy(0, 50, 8);
    tests.push(testSuite.assertEqual(
        zeroAmpEnergy,
        0,
        '零振幅波浪能量为0',
        '振幅为0时能量应为0'
    ));
    
    const shoalingCoeff1 = WavePhysics.calculateShoalingCoefficient(50, 8);
    tests.push(testSuite.assertRange(
        shoalingCoeff1,
        0.9,
        1.1,
        '深水浅化系数 ≈ 1',
        `深水中Ks=${shoalingCoeff1.toFixed(3)}`
    ));
    
    const shoalingCoeff2 = WavePhysics.calculateShoalingCoefficient(5, 8);
    tests.push(testSuite.assertTrue(
        shoalingCoeff2 > 1,
        '浅水区波高增大',
        `浅水中Ks=${shoalingCoeff2.toFixed(3)} > 1`
    ));
    
    let shoalingMonotonic = true;
    let prevKs = WavePhysics.calculateShoalingCoefficient(100, 8);
    for (let d = 90; d >= 2; d -= 10) {
        const ks = WavePhysics.calculateShoalingCoefficient(d, 8);
        if (ks < prevKs * 0.99) {
            shoalingMonotonic = false;
            break;
        }
        prevKs = ks;
    }
    tests.push(testSuite.assertTrue(
        shoalingMonotonic,
        '浅化系数随水深减小而非递减',
        '水深越浅，Ks应越大或不变'
    ));
    
    const CgDeep = WavePhysics.calculateGroupVelocity(100, 8);
    const CgShallow = WavePhysics.calculateGroupVelocity(5, 8);
    tests.push(testSuite.assertTrue(
        CgDeep > CgShallow,
        '浅水区群速度减小',
        `深水Cg=${CgDeep.toFixed(2)} > 浅水Cg=${CgShallow.toFixed(2)}`
    ));
    
    tests.push(testSuite.assertRange(
        CgDeep / Math.sqrt(9.81 * 100),
        0.49,
        0.51,
        '深水群速度 ≈ ½√(gd)',
        `深水中n=${(CgDeep / Math.sqrt(9.81 * 100)).toFixed(3)}`
    ));
    
    const deepAmplitude = 1;
    const deepDepth = 100;
    const shallowDepth = 10;
    const Ks = WavePhysics.calculateShoalingCoefficient(shallowDepth, 8);
    const shallowAmplitude = deepAmplitude * Ks;
    
    const conservation = WavePhysics.energyFluxConservation(
        deepAmplitude, deepDepth, 8, shallowAmplitude, shallowDepth
    );
    tests.push(testSuite.assertTrue(
        conservation.isConserved,
        '浅化过程能量守恒',
        `能量比${conservation.ratio.toFixed(3)}，在±15%容差内`
    ));
    
    const LDeep = WavePhysics.calculateWavelength(100, 8);
    for (let T = 4; T <= 20; T += 4) {
        const L = WavePhysics.calculateWavelength(100, T);
        const L0 = 9.81 * T * T / (2 * Math.PI);
        tests.push(testSuite.assertRange(
            Math.abs(L - L0) / L0,
            0,
            0.02,
            `深水波长验证 T=${T}s`,
            `误差${(Math.abs(L-L0)/L0*100).toFixed(2)}% < 2%`
        ));
    }
    
    const breaking1 = WavePhysics.breakingCriteria(1, 10);
    tests.push(testSuite.assertTrue(
        !breaking1.isBreaking,
        '小振幅波浪不破碎',
        `H/d=${breaking1.breakingRatio.toFixed(2)} < 0.78`
    ));
    
    const breaking2 = WavePhysics.breakingCriteria(2, 2);
    tests.push(testSuite.assertTrue(
        breaking2.isBreaking,
        '极浅水区波浪破碎',
        `H/d=${breaking2.breakingRatio.toFixed(2)} > 0.78`
    ));
    
    const criticalH = 0.78 * 10;
    const breaking3 = WavePhysics.breakingCriteria(criticalH - 0.1, 10);
    tests.push(testSuite.assertTrue(
        !breaking3.isBreaking,
        '临界值以下不破碎',
        `H/d=${breaking3.breakingRatio.toFixed(3)} ≈ 0.78`
    ));
    
    const breaking4 = WavePhysics.breakingCriteria(criticalH + 0.1, 10);
    tests.push(testSuite.assertTrue(
        breaking4.isBreaking,
        '临界值以上破碎',
        `H/d=${breaking4.breakingRatio.toFixed(3)} ≈ 0.78`
    ));
    
    tests.push(testSuite.assertEqual(
        WavePhysics.breakingCriteria(0, 10).breakingRatio,
        0,
        '零振幅破碎比为0',
        '振幅为0时H/d=0'
    ));
    
    const Shallow = WavePhysics.calculateWavelength(2, 8);
    tests.push(testSuite.assertTrue(
        LDeep > LShallow,
        '浅水区波长缩短',
        `深水波长${LDeep.toFixed(1)}m > 浅水波长${LShallow.toFixed(1)}m`
    ));
    
    for (let T = 2; T <= 30; T += 4) {
        const L1 = WavePhysics.calculateWavelength(10, T);
        const L2 = WavePhysics.calculateWavelength(5, T);
        tests.push(testSuite.assertTrue(
            L1 > L2,
            `相同周期(T=${T}s)水深越浅波长越短`,
            `${L1.toFixed(1)}m > ${L2.toFixed(1)}m`
        ));
    }
    
    for (let d = 1; d <= 100; d += 10) {
        const n = (WavePhysics.calculateGroupVelocity(d, 8) / 
                   Math.sqrt(9.81 * d));
        tests.push(testSuite.assertRange(
            n,
            0.5,
            1.01,
            `能量传递系数范围 d=${d}m`,
            `n=${n.toFixed(3)} ∈ [0.5,1]`
        ));
    }
    
    const shallowCg = WavePhysics.calculateGroupVelocity(1, 8);
    const shallowC = Math.sqrt(9.81 * 1);
    tests.push(testSuite.assertRange(
        shallowCg / shallowC,
        0.97,
        1.03,
        '极浅水区群速度 ≈ 波速',
        `浅水中n=${(shallowCg/shallowC).toFixed(3)} ≈ 1`
    ));
    
    testSuites.energy.tests = tests;
    return tests;
}

function runShoalingTests() {
    const tests = [];
    
    const speed = WavePhysics.calculateWaveSpeed(10);
    tests.push(testSuite.assertRange(
        speed,
        9.8,
        9.95,
        '10m水深波速',
        `√(9.81×10) ≈ ${speed.toFixed(2)} m/s`
    ));
    
    const deepSpeed = WavePhysics.calculateDeepWaterSpeed(100);
    tests.push(testSuite.assertRange(
        deepSpeed,
        12,
        13,
        '深水波速计算',
        `波长100m，波速${deepSpeed.toFixed(2)} m/s`
    ));
    
    for (let depth = 0.5; depth <= 100; depth += 10) {
        const C = WavePhysics.calculateWaveSpeed(depth);
        tests.push(testSuite.assertTrue(
            C >= 0,
            `波速非负性 d=${depth}m`,
            `C=${C.toFixed(2)} m/s ≥ 0`
        ));
    }
    
    const refWeak = WavePhysics.refractionIntensity(10, 50, 40);
    tests.push(testSuite.assertTrue(
        refWeak.intensity === 'weak' || refWeak.intensity === 'none',
        '小角度差弱折射',
        `角度变化${refWeak.angleChange.toFixed(2)}° → ${refWeak.intensity}`
    ));
    
    const refStrong = WavePhysics.refractionIntensity(60, 100, 5);
    tests.push(testSuite.assertTrue(
        refStrong.intensity === 'strong' || refStrong.intensity === 'moderate',
        '大角度差强折射',
        `角度变化${refStrong.angleChange.toFixed(2)}° → ${refStrong.intensity}`
    ));
    
    tests.push(testSuite.assertTrue(
        refStrong.angleChange >= 0,
        '折射角变化非负',
        `角度变化${refStrong.angleChange.toFixed(2)}° ≥ 0`
    ));
    
    testSuites.shoaling.tests = tests;
    return tests;
}

function renderTestResults() {
    const container = document.getElementById('testSuites');
    let html = '';
    let totalPassed = 0;
    let totalTests = 0;
    
    for (const [key, suite] of Object.entries(testSuites)) {
        const passed = suite.tests.filter(t => t.passed).length;
        const total = suite.tests.length;
        const allPassed = passed === total && total > 0;
        
        totalPassed += passed;
        totalTests += total;
        
        html += `
            <div class="test-suite">
                <div class="suite-header">
                    <div class="suite-title">
                        <span class="suite-icon">${suite.icon}</span>
                        ${suite.name}
                    </div>
                    <div class="suite-result ${allPassed ? 'pass' : 'fail'}">
                        ${allPassed ? '✅ 全部通过' : '❌ ' + passed + '/' + total}
                    </div>
                </div>
                <div class="formula">
                    ${getFormulaDescription(key)}
                </div>
                ${suite.tests.map(test => `
                    <div class="test-case ${test.passed ? 'pass' : 'fail'}">
                        <div class="test-case-header">
                            <span class="test-name">${test.name}</span>
                            <span class="test-status ${test.passed ? 'pass' : 'fail'}">
                                ${test.passed ? 'PASS' : 'FAIL'}
                            </span>
                        </div>
                        <div class="test-details">
                            ${test.details}<br>
                            ${!test.passed ? `预期: <span class="test-expected">${test.expected}</span>, 
                            实际: <span class="test-actual">${test.actual}</span>` : ''}
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    }
    
    container.innerHTML = html;
    
    document.getElementById('totalTests').textContent = totalTests;
    document.getElementById('passedTests').textContent = totalPassed;
    document.getElementById('failedTests').textContent = totalTests - totalPassed;
    
    const coverage = totalTests > 0 ? Math.round((totalPassed / totalTests) * 100) : 0;
    document.getElementById('testCoverage').textContent = coverage + '%';
    document.getElementById('totalProgress').style.width = coverage + '%';
}

function getFormulaDescription(key) {
    const formulas = {
        snell: '斯涅尔定律: sin(θ₁)/sin(θ₂) = c₁/c₂，其中 c = √(g·d)',
        diffraction: '绕射因子: Kd = f(距离/开口宽度, 开口/波长比)',
        energy: '能量守恒: E·Cg = 常数，浅化系数 Ks = √(Cg₀/Cg)',
        shoaling: '群速度: Cg = n·C，其中 n = ½[1 + 2kd/sinh(2kd)]',
        convergence: '波长迭代: Lₙ₊₁ = (gT²/2π)·tanh(2πd/Lₙ)',
        robustness: '边界条件: 零值、极值、非法参数处理'
    };
    return formulas[key] || '';
}

function runConvergenceTests() {
    const tests = [];
    
    for (let d = 1; d <= 100; d += 10) {
        for (let T = 4; T <= 20; T += 4) {
            const L = WavePhysics.calculateWavelength(d, T);
            const k = 2 * Math.PI / L;
            const tanhKD = Math.tanh(k * d);
            const L_recon = (9.81 * T * T / (2 * Math.PI)) * tanhKD;
            
            tests.push(testSuite.assertRange(
                Math.abs(L - L_recon) / L,
                0,
                0.001,
                `波长色散收敛 d=${d}m T=${T}s`,
                `误差${(Math.abs(L-L_recon)/L*100).toFixed(4)}% < 0.1%`
            ));
        }
    }
    
    for (let d = 1; d <= 50; d += 7) {
        for (let T = 4; T <= 16; T += 4) {
            const L = WavePhysics.calculateWavelength(d, T);
            const k = 2 * Math.PI / L;
            const C = L / T;
            const n = 0.5 * (1 + (2 * k * d) / Math.sinh(2 * k * d));
            const Cg = C * n;
            
            const ks = WavePhysics.calculateShoalingCoefficient(d, T);
            const ks_expected = Math.sqrt(
                (WavePhysics.calculateGroupVelocity(100, T) / 
                 WavePhysics.calculateWaveEnergy(1, 100, T) * 
                 WavePhysics.calculateWaveEnergy(1, d, T)) / Cg
            );
            
            tests.push(testSuite.assertRange(
                ks,
                0.9,
                1.5,
                `浅化系数范围 d=${d}m T=${T}s`,
                `Ks=${ks.toFixed(3)} ∈ [0.9,1.5]`
            ));
        }
    }
    
    let convergences = [];
    for (let T = 5; T <= 15; T += 5) {
        const g = 9.81;
        let L = (g * T * T) / (2 * Math.PI);
        let diffs = [];
        
        for (let i = 0; i < 10; i++) {
            const k = 2 * Math.PI / L;
            const tanhKD = Math.tanh(k * 10);
            const newL = (g * T * T / (2 * Math.PI)) * tanhKD;
            diffs.push(Math.abs(newL - L) / L);
            L = newL;
        }
        
        convergences.push(diffs);
        tests.push(testSuite.assertTrue(
            diffs[5] < 0.001,
            `5次迭代后收敛 T=${T}s`,
            `第5次迭代误差${(diffs[5]*100).toFixed(4)}% < 0.1%`
        ));
    }
    
    const testWave = {H: 2, T: 10, d: 20};
    const L1 = WavePhysics.calculateWavelength(testWave.d, testWave.T);
    const L2 = WavePhysics.calculateWavelength(testWave.d, testWave.T + 0.001);
    tests.push(testSuite.assertRange(
        Math.abs(L2 - L1) / L1,
        0,
        0.01,
        '小参数变化敏感性',
        `周期变化0.001s导致波长变化${(Math.abs(L2-L1)/L1*100).toFixed(3)}%`
    ));
    
    const kdValues = [0.1, 0.5, 1, 2, 5, 10];
    kdValues.forEach(kd => {
        const sinh = Math.sinh(2 * kd);
        const n = 0.5 * (1 + (2 * kd) / sinh);
        tests.push(testSuite.assertRange(
            n,
            0.5,
            1.0,
            `能量系数范围 kd=${kd}`,
            `n=${n.toFixed(4)} ∈ [0.5,1]`
        ));
    });
    
    const testD = 10;
    const testT = 8;
    let prev = 0;
    let stable = true;
    for (let iter = 1; iter <= 15; iter++) {
        const g = 9.81;
        let L = (g * testT * testT) / (2 * Math.PI);
        for (let i = 0; i < iter; i++) {
            const k = 2 * Math.PI / L;
            L = (g * testT * testT / (2 * Math.PI)) * Math.tanh(k * testD);
        }
        if (iter > 1 && Math.abs(L - prev) / prev > 0.0001) {
            if (iter > 5) stable = false;
        }
        prev = L;
    }
    tests.push(testSuite.assertTrue(
        stable,
        '5次迭代后结果稳定',
        '迭代算法应在5次内收敛'
    ));
    
    testSuites.convergence.tests = tests;
    return tests;
}

function runRobustnessTests() {
    const tests = [];
    
    const edgeDepths = [0, 0.01, 0.1, 1000, 10000];
    edgeDepths.forEach(d => {
        const speed = WavePhysics.calculateWaveSpeed(d);
        tests.push(testSuite.assertTrue(
            !isNaN(speed) && isFinite(speed) && speed >= 0,
            `极端水深波速有效性 d=${d}m`,
            `c=${speed.toFixed(4)} m/s ≥ 0`
        ));
    });
    
    const edgeAmplitudes = [0, 0.001, 100];
    edgeAmplitudes.forEach(H => {
        const energy = WavePhysics.calculateWaveEnergy(H, 50, 8);
        tests.push(testSuite.assertTrue(
            !isNaN(energy) && isFinite(energy) && energy >= 0,
            `极端振幅能量有效性 H=${H}m`,
            `E=${energy.toFixed(4)} W/m ≥ 0`
        ));
    });
    
    const edgePeriods = [0.1, 1, 100];
    edgePeriods.forEach(T => {
        const L = WavePhysics.calculateWavelength(50, T);
        tests.push(testSuite.assertTrue(
            !isNaN(L) && isFinite(L) && L > 0,
            `极端周期波长有效性 T=${T}s`,
            `L=${L.toFixed(4)} m > 0`
        ));
    });
    
    const refractionTests = [
        {angle: -10, d1: 100, d2: 10},
        {angle: 100, d1: 100, d2: 10},
        {angle: 45, d1: 0, d2: 10},
        {angle: 45, d1: 100, d2: 0}
    ];
    
    refractionTests.forEach(test => {
        const result = WavePhysics.snellRefraction(test.angle, test.d1, test.d2);
        tests.push(testSuite.assertTrue(
            !isNaN(result.refractedAngle) && isFinite(result.refractedAngle),
            `边界折射角度有效 θ=${test.angle}° d1=${test.d1} d2=${test.d2}`,
            `θr=${result.refractedAngle.toFixed(2)}°`
        ));
    });
    
    const diffractionParams = [
        {dist: -100, gap: 50, lambda: 100},
        {dist: 0, gap: 0.1, lambda: 100},
        {dist: 1000, gap: 1, lambda: 1000}
    ];
    
    diffractionParams.forEach(p => {
        const kd = WavePhysics.calculateDiffractionFactor(p.dist, p.gap, p.lambda);
        tests.push(testSuite.assertTrue(
            !isNaN(kd) && isFinite(kd) && kd >= 0 && kd <= 1,
            `极端参数绕射因子有效 dist=${p.dist} gap=${p.gap}`,
            `Kd=${kd.toFixed(4)} ∈ [0,1]`
        ));
    });
    
    const harborTests = [
        {x: 0, y: 0},
        {x: 10000, y: 10000},
        {x: 400, y: 300},
        {x: Infinity, y: Infinity}
    ];
    
    harborTests.forEach(p => {
        if (isFinite(p.x) && isFinite(p.y)) {
            const hd = WavePhysics.calculateHarborDiffraction(p.x, p.y, 400, 300, 100);
            tests.push(testSuite.assertTrue(
                !isNaN(hd) && isFinite(hd),
                `极端坐标港内绕射因子 (${p.x},${p.y})`,
                `Kd=${hd.toFixed(4)}`
            ));
        }
    });
    
    const refractionResults = [];
    for (let angle = 0; angle <= 90; angle += 15) {
        const result = WavePhysics.snellRefraction(angle, 100, 10);
        refractionResults.push(result.refractedAngle);
    }
    
    const isMonotonic = refractionResults.every((val, i, arr) => 
        i === 0 || val >= arr[i-1] * 0.999
    );
    tests.push(testSuite.assertTrue(
        isMonotonic,
        '折射角度随入射角度单调递增',
        '角度-折射曲线应单调'
    ));
    
    const ksValues = [];
    for (let d = 50; d >= 1; d -= 5) {
        ksValues.push(WavePhysics.calculateShoalingCoefficient(d, 8));
    }
    const ksMonotonic = ksValues.every((val, i, arr) => 
        i === 0 || val >= arr[i-1] * 0.999
    );
    tests.push(testSuite.assertTrue(
        ksMonotonic,
        '浅化系数随水深减小而非递减',
        '水深越浅，Ks应越大或不变'
    ));
    
    const breakingCriteria = [];
    for (let H = 0.01; H <= 10; H += 0.5) {
        const result = WavePhysics.breakingCriteria(H, 10);
        breakingCriteria.push(result.isBreaking);
    }
    let transitionCount = 0;
    for (let i = 1; i < breakingCriteria.length; i++) {
        if (breakingCriteria[i] !== breakingCriteria[i-1]) transitionCount++;
    }
    tests.push(testSuite.assertTrue(
        transitionCount <= 1,
        '破碎判据单一过渡',
        '应只有一次非破碎→破碎转变'
    ));
    
    let allMonotonic = true;
    const depths = [100, 50, 20, 10, 5, 2];
    for (let i = 1; i < depths.length; i++) {
        const prev = WavePhysics.calculateGroupVelocity(depths[i-1], 8);
        const curr = WavePhysics.calculateGroupVelocity(depths[i], 8);
        if (curr > prev * 1.001) {
            allMonotonic = false;
            break;
        }
    }
    tests.push(testSuite.assertTrue(
        allMonotonic,
        '群速度随水深减小而非递增',
        '水深越浅，群速度应越小或不变'
    ));
    
    const refractionAngles = [];
    for (let angle = 0; angle <= 85; angle += 5) {
        refractionAngles.push(WavePhysics.snellRefraction(angle, 100, 10).refractedAngle);
    }
    let allValid = refractionAngles.every(a => a >= 0 && a <= 90);
    tests.push(testSuite.assertTrue(
        allValid,
        '所有折射角度均在[0,90]°范围内',
        '折射角度应保持在物理有效范围内'
    ));
    
    testSuites.robustness.tests = tests;
    return tests;
}

function visualizeSnellLaw() {
    const canvas = document.getElementById('snellCanvas');
    const ctx = canvas.getContext('2d');
    
    ctx.fillStyle = '#f8f9fa';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    const boundaryY = 150;
    
    ctx.fillStyle = 'rgba(52, 152, 219, 0.3)';
    ctx.fillRect(0, 0, canvas.width, boundaryY);
    ctx.fillStyle = 'rgba(41, 128, 185, 0.5)';
    ctx.fillRect(0, boundaryY, canvas.width, canvas.height - boundaryY);
    
    ctx.strokeStyle = '#2c3e50';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, boundaryY);
    ctx.lineTo(canvas.width, boundaryY);
    ctx.stroke();
    
    ctx.strokeStyle = '#95a5a6';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(250, 50);
    ctx.lineTo(250, 250);
    ctx.stroke();
    ctx.setLineDash([]);
    
    const incidentAngle = 45;
    const result = WavePhysics.snellRefraction(incidentAngle, 100, 10);
    
    const incidentRad = incidentAngle * Math.PI / 180;
    const incidentEndX = 250 - Math.sin(incidentRad) * 100;
    const incidentEndY = boundaryY - Math.cos(incidentRad) * 100;
    
    ctx.strokeStyle = '#27ae60';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(incidentEndX, incidentEndY);
    ctx.lineTo(250, boundaryY);
    ctx.stroke();
    
    const refractRad = result.refractedAngle * Math.PI / 180;
    const refractEndX = 250 + Math.sin(refractRad) * 80;
    const refractEndY = boundaryY + Math.cos(refractRad) * 80;
    
    ctx.strokeStyle = '#e74c3c';
    ctx.beginPath();
    ctx.moveTo(250, boundaryY);
    ctx.lineTo(refractEndX, refractEndY);
    ctx.stroke();
    
    ctx.fillStyle = '#2c3e50';
    ctx.font = '12px Arial';
    ctx.fillText('深水 (100m)', 20, 30);
    ctx.fillText('浅水 (10m)', 20, boundaryY + 30);
    ctx.fillStyle = '#27ae60';
    ctx.fillText(`入射 ${incidentAngle}°`, incidentEndX - 20, incidentEndY - 10);
    ctx.fillStyle = '#e74c3c';
    ctx.fillText(`折射 ${result.refractedAngle.toFixed(1)}°`, refractEndX + 10, refractEndY);
    
    ctx.fillStyle = '#2c3e50';
    ctx.fillText(`反射系数 R = ${result.reflectionCoefficient.toFixed(2)}`, 350, 50);
    ctx.fillText(`透射系数 T = ${result.transmissionCoefficient.toFixed(2)}`, 350, 70);
    ctx.fillText(`sin(θ₁)/sin(θ₂) = ${(Math.sin(incidentRad)/Math.sin(refractRad)).toFixed(2)}`, 350, 90);
    ctx.fillText(`c₁/c₂ = ${(Math.sqrt(9.81*100)/Math.sqrt(9.81*10)).toFixed(2)}`, 350, 110);
}

function visualizeEnergyConservation() {
    const canvas = document.getElementById('energyCanvas');
    const ctx = canvas.getContext('2d');
    
    ctx.fillStyle = '#f8f9fa';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    const depths = [];
    const energies = [];
    const ksValues = [];
    
    for (let d = 1; d <= 50; d++) {
        depths.push(d);
        const ks = WavePhysics.calculateShoalingCoefficient(d, 8);
        ksValues.push(ks);
        const energy = WavePhysics.calculateWaveEnergy(ks, d, 8);
        energies.push(energy);
    }
    
    const maxEnergy = Math.max(...energies);
    const maxKs = Math.max(...ksValues);
    
    ctx.strokeStyle = '#bdc3c7';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 5; i++) {
        const y = 50 + i * 40;
        ctx.beginPath();
        ctx.moveTo(50, y);
        ctx.lineTo(450, y);
        ctx.stroke();
    }
    
    ctx.strokeStyle = '#3498db';
    ctx.lineWidth = 3;
    ctx.beginPath();
    energies.forEach((e, i) => {
        const x = 50 + (i / energies.length) * 400;
        const y = 250 - (e / maxEnergy) * 200;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    });
    ctx.stroke();
    
    ctx.strokeStyle = '#e74c3c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ksValues.forEach((ks, i) => {
        const x = 50 + (i / ksValues.length) * 400;
        const y = 250 - ((ks - 0.8) / (maxKs - 0.8)) * 200;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    });
    ctx.stroke();
    
    ctx.fillStyle = '#2c3e50';
    ctx.font = '12px Arial';
    ctx.fillText('水深 (m)', 230, 280);
    ctx.fillText('能量通量 E·Cg', 20, 30);
    
    ctx.fillStyle = '#3498db';
    ctx.fillRect(460, 50, 15, 15);
    ctx.fillStyle = '#2c3e50';
    ctx.fillText('能量通量', 480, 62);
    
    ctx.fillStyle = '#e74c3c';
    ctx.fillRect(460, 80, 15, 15);
    ctx.fillStyle = '#2c3e50';
    ctx.fillText('浅化系数 Ks', 480, 92);
    
    ctx.font = '11px Arial';
    ctx.fillStyle = '#7f8c8d';
    ctx.fillText('浅水区能量守恒', 350, 260);
    ctx.fillText('波高增大，群速度减小', 350, 275);
}

function runAllTests() {
    runSnellLawTests();
    runDiffractionTests();
    runEnergyConservationTests();
    runShoalingTests();
    runConvergenceTests();
    runRobustnessTests();
    renderTestResults();
    visualizeSnellLaw();
    visualizeEnergyConservation();
}

function runSnellTests() {
    runSnellLawTests();
    renderTestResults();
    visualizeSnellLaw();
}

function runDiffractionTests() {
    runDiffractionTests();
    renderTestResults();
}

function runEnergyTests() {
    runEnergyConservationTests();
    renderTestResults();
    visualizeEnergyConservation();
}

function runShoalingTests() {
    runShoalingTests();
    renderTestResults();
}

function runConvergenceTestSuite() {
    runConvergenceTests();
    renderTestResults();
}

function runRobustnessTestSuite() {
    runRobustnessTests();
    renderTestResults();
}

window.onload = function() {
    runAllTests();
};
