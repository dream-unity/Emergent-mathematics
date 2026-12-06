const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Engine = require('../emergent-mathematics/engine.js');
const Curriculum = require('../emergent-mathematics/curriculum.js');
const EMScene = require('../emergent-mathematics/scenes.js');

function fakeCanvas(width = 720, height = 460) {
  const drawn = { rectangles: [], texts: [], arcs: 0, strokes: 0 };
  const ctx = {
    clearRect() {},
    fillRect() {},
    setTransform() {},
    translate() {},
    rotate() {},
    save() {},
    restore() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    quadraticCurveTo() {},
    arcTo() {},
    arc() { drawn.arcs++; },
    rect(x, y, w, h) { drawn.rectangles.push([x, y, w, h]); },
    clip() {},
    fill() {},
    stroke() { drawn.strokes++; },
    setLineDash() {},
    measureText(s) { return { width: String(s).length * 7 }; },
    fillText(s) { drawn.texts.push(String(s)); }
  };
  return {
    drawn,
    canvas: {
      width,
      height,
      style: {},
      getContext: () => ctx,
      getBoundingClientRect: () => ({ width, height, left: 0, top: 0 }),
      addEventListener() {},
      removeEventListener() {}
    }
  };
}

function loadSceneInSandbox() {
  const context = vm.createContext({
    Math, Number, String, Array, Object, Set, Map, JSON, RegExp, Date, Error,
    isFinite, isNaN, parseFloat, parseInt,
    module: { exports: {} },
    performance: { now: () => 0 },
    requestAnimationFrame: () => 1,
    cancelAnimationFrame() {},
    addEventListener() {},
    removeEventListener() {},
    document: { addEventListener() {}, removeEventListener() {} }
  });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../emergent-mathematics/scenes.js'), 'utf8'), context);
  return context.module.exports;
}

test('Concept Primer generates domain-specific plain-language meaning, notation, assumptions, prototype, and trap across syllabus families', () => {
  const probes = [
    { group: 'Pure', sectionId: '9709-1.1', title: 'Quadratic maxima', expectEyebrow: /Functions|Quadratics/i },
    { group: 'Pure', sectionId: '9709-1.7', title: 'Differentiation & turning points', expectEyebrow: /Differentiation/i },
    { group: 'Pure', sectionId: '9709-1.8', title: 'Definite integration', expectEyebrow: /Integration/i },
    { group: 'Pure', sectionId: '9709-3.8', title: 'Separable differential equations', expectEyebrow: /Exponentials|Logs|Rate/i },
    { group: 'Pure', sectionId: '9709-3.7', title: 'Vectors & dot product', expectEyebrow: /Vectors/i },
    { group: 'Pure', sectionId: '9709-3.9', title: 'Complex numbers & Argand plane', expectEyebrow: /Complex/i },
    { group: 'Pure', sectionId: '9231-1.3', title: 'Matrix transformations', expectEyebrow: /Matrices/i },
    { group: 'Pure', sectionId: '9231-1.4', title: 'Polar curves', expectEyebrow: /Polar|Trig|Circular/i },
    { group: 'Mechanics', sectionId: '9709-4.1', title: 'Kinematics & projectiles', expectEyebrow: /Mechanics/i },
    { group: 'Statistics', sectionId: '9709-6.4', title: 'Hypothesis testing', expectEyebrow: /Hypothesis|Inference|Sampling/i },
    { group: 'Pure', sectionId: '9709-1.5', title: 'Trigonometry & R-form', expectEyebrow: /Trig|Circular/i },
    { group: 'Pure', sectionId: '9709-3.2', title: 'Exponentials & logarithms', expectEyebrow: /Exponentials|Logs/i }
  ];

  for (const probe of probes) {
    const p = Engine.buildConceptPrimer(probe);
    assert.ok(p && typeof p === 'object', `primer missing for ${probe.sectionId}`);
    assert.ok(p.title && p.title.length > 5);
    assert.ok(p.meaning && p.meaning.length > 25);
    assert.ok(Array.isArray(p.notation) && p.notation.length >= 2);
    assert.ok(typeof p.assumptions === 'string' && p.assumptions.length > 15);
    assert.ok(p.prototype && p.prototype.length > 15);
    assert.ok(p.trap && p.trap.length > 15);
    assert.match(p.eyebrow, probe.expectEyebrow);
  }
});

test('Inverse reflection sketch grader rewards true reflection across y = x and catches tracing f(x) itself', () => {
  const problem = {
    scene: {
      xMin: 0,
      xMax: 4,
      yMin: 0,
      yMax: 4.5,
      curves: [{ fn: x => Math.exp(0.35 * x), label: 'y = e^(0.35x)', color: 'mint' }]
    }
  };

  // Accurate reflection points (f(t), t)
  const trueInversePts = [];
  for (let i = 0; i <= 20; i++) {
    const t = (i / 20) * 4;
    const y = Math.exp(0.35 * t);
    trueInversePts.push({ x: y, y: t });
  }
  const pass = Engine.gradeInverseSketch(trueInversePts, problem);
  assert.equal(pass.enoughData, true);
  assert.equal(pass.ok, true);
  assert.ok(pass.score >= 70);

  // Tracing original curve f(x) instead of reflecting across y = x
  const originalPts = [];
  for (let i = 0; i <= 20; i++) {
    const t = (i / 20) * 4;
    originalPts.push({ x: t, y: Math.exp(0.35 * t) });
  }
  const fail = Engine.gradeInverseSketch(originalPts, problem);
  assert.equal(fail.enoughData, true);
  assert.equal(fail.ok, false);
  assert.match(fail.message, /reflect|y = x|swap/i);

  // Too few points guard
  const shortRes = Engine.gradeInverseSketch([{ x: 1, y: 0 }], problem);
  assert.equal(shortRes.enoughData, false);
});

test('Multi-method derivation chain recognises valid alternative mathematical strategies', () => {
  const quadProblem = {
    givens: ['y = x^2 - 6x + 11'],
    scene: { xMin: -2, xMax: 8, curves: [{ fn: x => x * x - 6 * x + 11 }] }
  };
  const ctsChain = Engine.verifyDerivationChain([
    'x^2 - 6x + 11',
    '(x - 3)^2 + 2'
  ], quadProblem);
  assert.equal(ctsChain.ok, true);
  assert.ok(ctsChain.strategyRecognised, 'expected completing-the-square recognition');
  assert.equal(ctsChain.strategyRecognised.id, 'completing-the-square');

  const logProblem = {
    givens: ['y = 5*e^(0.2*x)'],
    scene: { xMin: 0, xMax: 5, curves: [{ fn: x => 5 * Math.exp(0.2 * x) }] }
  };
  const logChain = Engine.verifyDerivationChain([
    'ln(5*e^(0.2*x))',
    'ln(5) + 0.2*x'
  ], logProblem);
  assert.equal(logChain.ok, true);
  assert.ok(logChain.strategyRecognised, 'expected log-linearisation recognition');
  assert.equal(logChain.strategyRecognised.id, 'log-linearisation');
});

test('Expanded Counterexample Bank includes all 5 new conjectures (16 unique total) with working witnesses', () => {
  const newCases = [
    { probe: { group: 'Pure', sectionId: '9231-2.2', title: 'Determinant sum' }, id: 'ce-matrix-det-sum', witness: { a: '2', b: '3' } },
    { probe: { group: 'Statistics', sectionId: '9709-6.4', title: 'Standard error' }, id: 'ce-pvalue-null', witness: { n: '4' } },
    { probe: { group: 'Pure', sectionId: '9231-1.4', title: 'Polar area' }, id: 'ce-polar-area-linear', witness: { r: '3', t: '2' } },
    { probe: { group: 'Mechanics', sectionId: '9231-3.6', title: 'Restitution & kinetic energy' }, id: 'ce-restitution-ke', witness: { u: '4' } },
    { probe: { group: 'Pure', sectionId: '9231-2.5', title: 'De Moivre power' }, id: 'ce-de-moivre-power', witness: { t: '1' } }
  ];

  for (const tc of newCases) {
    let found = null;
    for (let s = 1; s <= 40; s++) {
      const ch = Engine.buildCounterexampleChallenge(tc.probe, s);
      if (ch.id === tc.id) { found = ch; break; }
    }
    assert.ok(found, `expected ${tc.id} to be selectable for ${tc.probe.sectionId}`);
    const res = Engine.verifyCounterexample(found, tc.witness);
    assert.equal(res.ok, true, `expected witness to disprove ${tc.id}: ${res.message}`);
  }
});

test('Expanded Proof Bank includes 4 new formal proofs (10 total) with airtight pass & fallacy detection', () => {
  const probes = [
    { probe: { group: 'Pure', sectionId: '9231-1.7', title: 'Induction divisibility' }, expectedId: 'proof-induction-divisibility' },
    { probe: { group: 'Pure', sectionId: '9231-2.5', title: 'De Moivre triple angle' }, expectedId: 'proof-de-moivre-triple' },
    { probe: { group: 'Mechanics', sectionId: '9709-4.5', title: 'Work-energy variable force' }, expectedId: 'proof-work-energy-variable' },
    { probe: { group: 'Statistics', sectionId: '9231-4.5', title: 'PGF mean identity' }, expectedId: 'proof-pgf-mean' }
  ];

  for (const { probe, expectedId } of probes) {
    let proof = null;
    for (let s = 1; s <= 40; s++) {
      const cand = Engine.buildProofChallenge(probe, s);
      if (cand.id === expectedId) { proof = cand; break; }
    }
    assert.ok(proof, `expected ${expectedId} to be selectable for ${probe.sectionId}`);
    const right = {};
    for (const slot of proof.slots) {
      right[slot.id] = 'ok';
    }
    const okRes = Engine.verifyProofBuilder(proof, right);
    assert.equal(okRes.ok, true, `correct selections should pass ${expectedId}`);

    const wrong = { ...right };
    const badOpt = proof.slots[0].options.find(o => o.id !== 'ok');
    wrong[proof.slots[0].id] = badOpt.id;
    const badRes = Engine.verifyProofBuilder(proof, wrong);
    assert.equal(badRes.ok, false);
    assert.ok(badRes.message.length > 10);
  }
});

test('Expanded Inverse Modeling Bank includes 3 new families (9 total) with exact target solutions', () => {
  const probes = [
    { probe: { group: 'Pure', sectionId: '9709-3.8', title: 'Exponential decay ODE' }, expectedId: 'inv-exponential' },
    { probe: { group: 'Mechanics', sectionId: '9231-3.1', title: 'Projectile trajectory' }, expectedId: 'inv-projectile' },
    { probe: { group: 'Statistics', sectionId: '9709-6.4', title: 'Sampling & hypothesis test' }, expectedId: 'inv-sampling' }
  ];

  for (const { probe, expectedId } of probes) {
    const inv = Engine.buildInverseChallenge(probe, 5);
    assert.equal(inv.id, expectedId, `expected ${expectedId} for ${probe.sectionId}`);
    assert.ok(inv.constraints.length >= 2);
    if (inv.targetSolution) {
      const solved = Engine.verifyInverseModel(inv, inv.targetSolution);
      assert.equal(solved.ok, true, `targetSolution should satisfy all constraints for ${expectedId}`);
    }
  }
});

test('Expanded Synoptic Multi-Part Investigations include 4 new branching scenarios (12 total) with ECF grading', () => {
  const probes = [
    { probe: { group: 'Pure', sectionId: '9709-3.8', title: 'Separable ODE cooling' }, expectedId: 'syn-differential' },
    { probe: { group: 'Statistics', sectionId: '9709-6.4', title: 'Sample mean hypothesis test' }, expectedId: 'syn-hypothesis' },
    { probe: { group: 'Pure', sectionId: '9231-2.5', title: 'De Moivre complex power' }, expectedId: 'syn-complex-de-moivre' },
    { probe: { group: 'Mechanics', sectionId: '9231-3.1', title: 'Projectile motion' }, expectedId: 'syn-projectile-mechanics' }
  ];

  for (const { probe, expectedId } of probes) {
    const inv = Engine.buildSynopticInvestigation(probe, 11);
    assert.equal(inv.id, expectedId, `expected ${expectedId} for ${probe.sectionId}`);
    assert.equal(inv.parts.length, 3);
    assert.ok(inv.parts[2].branchTag, `Part (c) should carry a branchTag for ${expectedId}`);

    const exactSub = {};
    for (const p of inv.parts) exactSub[p.id] = String(p.exactValue);
    const exactRes = Engine.verifySynopticInvestigation(inv, exactSub);
    assert.equal(exactRes.ok, true);
    assert.equal(exactRes.exactCount, 3);

    const wrongA = inv.parts[0].exactValue + 1.25;
    const prev = { a: wrongA };
    const ecfB = inv.parts[1].ecfEvaluate(prev);
    prev.b = ecfB;
    const ecfC = inv.parts[2].ecfEvaluate(prev);
    const ecfRes = Engine.verifySynopticInvestigation(inv, {
      a: String(wrongA),
      b: String(ecfB),
      c: String(ecfC)
    });
    assert.equal(ecfRes.ok, false);
    assert.ok(ecfRes.ecfCount >= 1, `expected ECF method marks on ${expectedId}`);
  }
});

test('New canvas visual instruments (polar, clt, projectile, sketch-inverse) filter by domain and preserve single clip invariant', () => {
  const polarProb = { group: 'Pure', sectionId: '9231-1.4', title: 'Polar curves', scene: { xMin: 0, xMax: 6, yMin: -3, yMax: 3, curves: [{ fn: x => Math.cos(x), label: 'cos', color: 'mint' }] } };
  const cltProb = { group: 'Statistics', sectionId: '9709-6.3', title: 'Sample means', scene: { xMin: -3, xMax: 3, yMin: 0, yMax: 0.5, curves: [{ fn: x => Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI), label: 'N(0,1)', color: 'mint' }] } };
  const projProb = { group: 'Mechanics', sectionId: '9231-3.1', title: 'Projectile', scene: { xMin: 0, xMax: 5, yMin: 0, yMax: 20, curves: [{ fn: x => 16 * x - 4.9 * x * x, label: 'h(t)', color: 'mint' }] } };
  const quadProb = { group: 'Pure', sectionId: '9709-1.1', title: 'Quadratic maxima', scene: { xMin: 0, xMax: 5, yMin: 0, yMax: 10, curves: [{ fn: x => 1 + 0.5 * x * x, label: 'f(x)', color: 'mint' }] } };

  assert.ok(EMScene.availableInstruments(polarProb).some(i => i.id === 'polar'));
  assert.ok(EMScene.availableInstruments(cltProb).some(i => i.id === 'clt'));
  assert.ok(EMScene.availableInstruments(projProb).some(i => i.id === 'projectile'));
  assert.ok(EMScene.availableInstruments(quadProb).some(i => i.id === 'sketch-inverse'));
  assert.ok(!EMScene.availableInstruments(quadProb).some(i => i.id === 'polar'));
  assert.ok(!EMScene.availableInstruments(quadProb).some(i => i.id === 'clt'));

  const SceneMod = loadSceneInSandbox();
  const instrumentsToRender = [
    { prob: polarProb, mode: 'polar' },
    { prob: cltProb, mode: 'clt' },
    { prob: projProb, mode: 'projectile' },
    { prob: quadProb, mode: 'sketch-inverse' }
  ];

  for (const { prob, mode } of instrumentsToRender) {
    const fc = fakeCanvas();
    const ctrl = SceneMod.create(fc.canvas, () => {});
    ctrl.setProblem(prob);
    fc.drawn.rectangles.length = 0;
    ctrl.setInstrument({ mode, param: 0.5 });
    assert.equal(fc.drawn.rectangles.length, 1, `single clip invariant broken for instrument ${mode}`);
    const st = ctrl.getState();
    assert.ok(st.instrumentReadout && st.instrumentReadout.summary.length > 10, `missing readout for ${mode}`);
    ctrl.destroy();
  }
});

test('Dated HTML Written-Work Portfolio export includes givens, algebraic lines, strategy badge, and safely escapes HTML', () => {
  const entry = Curriculum.safeNotebookEntry({
    topicId: 'quadratic',
    sectionId: '9709-1.1',
    title: 'Vertex & <script>alert(1)</script>',
    question: 'Find the minimum value of y = x^2 - 6x + 11.',
    givens: ['y = x^2 - 6x + 11'],
    working: 'Completed the square to isolate vertex.',
    derivationLines: ['x^2 - 6x + 11', '(x - 3)^2 + 2'],
    strategyRecognised: 'Completing the square — vertex form directly exposes the extremum.',
    reflection: 'Increasing c shifts the parabola vertically without moving the vertex x-coordinate.',
    insight: 'Vertex form reveals both coordinates of the extremum simultaneously.',
    mode: 'solve',
    outcome: 'clean',
    methodReview: 'checked',
    date: '2026-12-06T12:00:00.000Z'
  });

  assert.equal(entry.derivationLines.length, 2);
  assert.match(entry.strategyRecognised, /Completing the square/);

  const html = Curriculum.formatNotebookPortfolioHTML([entry]);
  assert.match(html, /^<!doctype html>/i);
  assert.match(html, /Independent Mathematical Working/);
  assert.match(html, /Completing the square/);
  assert.match(html, /\(x - 3\)\^2 \+ 2/);
  assert.match(html, /Tutor \/ self-assessment notes/);
  assert.ok(!html.includes('<script>alert(1)</script>'), 'HTML output must escape untrusted characters');

  const md = Curriculum.formatNotebookMarkdown([entry]);
  assert.match(md, /Recognised derivation method/);
  assert.match(md, /Verified algebraic lines/);
});

test('Midnight Observatory Blue visual system is consistently applied with zero legacy green hexes', () => {
  const files = [
    'game.css',
    'scenes.js',
    'game.js',
    'icon.svg',
    'index.html'
  ].map(f => fs.readFileSync(path.join(__dirname, '..', 'emergent-mathematics', f), 'utf8'));

  const legacyGreens = /#(?:101b19|14221f|162623|1a2e2a|1a2d29|233834|2b4640|9cdec3|bcebd5|c2e078|6b8a6f|2a483c|122420|10221e|0f201c|0d1816)/i;
  for (const content of files) {
    assert.equal(legacyGreens.test(content), false, 'found legacy green hex in redesigned blue UI');
  }
  assert.match(files[0], /--bg:#0b1424/);
  assert.match(files[0], /--mint:#7ec8ff/);
  assert.match(files[4], /theme-color" content="#0b1424"/);
});
