const test = require('node:test');
const assert = require('node:assert/strict');
const ContentKit = require('../emergent-mathematics/content-kit.js');
global.window = { EMKit: ContentKit };
global.requestAnimationFrame = () => 1;
global.cancelAnimationFrame = () => {};
const Content = require('../emergent-mathematics/content.js');
const Engine = require('../emergent-mathematics/engine.js');
const Curriculum = require('../emergent-mathematics/curriculum.js');
const EMScene = require('../emergent-mathematics/scenes.js');

function fakeCanvas(width = 760, height = 460) {
  const drawn = { rectangles: [], texts: [], arcs: 0 };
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
    stroke() {},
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

test('Synoptic wrong-answer feedback never emits undefined and covers 6 domains with visual metadata', () => {
  const cases = [
    { problem: { group: 'Mechanics', sectionId: '9709-4.1' }, id: 'syn-mechanics', visualKind: 'synoptic-curve' },
    { problem: { group: 'Statistics', sectionId: '9709-5.3' }, id: 'syn-stats', visualKind: 'synoptic-normal' },
    { problem: { group: 'Pure', sectionId: '9709-3.7', scene: { kind: 'vectors' } }, id: 'syn-vectors', visualKind: 'synoptic-vectors' },
    { problem: { group: 'Pure', sectionId: '9709-1.7' }, id: 'syn-calculus', visualKind: 'synoptic-curve' },
    { problem: { group: 'Pure', topicId: 'decay', sectionId: '9709-2.2', scene: { kind: 'decay' } }, id: 'syn-exponential', visualKind: 'synoptic-curve' },
    { problem: { group: 'Pure', sectionId: '9231-1.3' }, id: 'syn-matrix', visualKind: 'synoptic-matrix' }
  ];

  for (const c of cases) {
    const inv = Engine.buildSynopticInvestigation(c.problem, 29);
    assert.equal(inv.id, c.id);
    assert.ok(Array.isArray(inv.givens) && inv.givens.length >= 1, `${c.id} has givens`);
    assert.ok(typeof inv.assumptions === 'string' && inv.assumptions.length > 10, `${c.id} has assumptions`);
    assert.equal(inv.visual.kind, c.visualKind, `${c.id} visual kind`);
    assert.ok(!inv.context.includes('1x²'), `${c.id} never prints 1x²`);

    // Wrong answers should never contain "undefined"
    const wrongRes = Engine.verifySynopticInvestigation(inv, { a: '-999', b: '-999', c: '-999' });
    assert.equal(wrongRes.ok, false);
    assert.ok(!wrongRes.message.includes('undefined'), `${c.id} summary has no undefined`);
    for (const p of wrongRes.parts) {
      assert.ok(!p.message.includes('undefined'), `${c.id} part ${p.id} has no undefined: ${p.message}`);
      assert.ok(p.message.length > 15, `${c.id} part ${p.id} gives meaningful guidance`);
    }

    // Exact answers pass
    const exact = {};
    for (const p of inv.parts) exact[p.id] = String(p.exactValue);
    const okRes = Engine.verifySynopticInvestigation(inv, exact);
    assert.equal(okRes.ok, true);
    assert.equal(okRes.exactCount, 3);
  }
});

test('Quadratic generator avoids -1t² notation and formatMathHTML wraps parenthesised fractions in .m-group', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const p = Content.generate('quadratic', 1, seed);
    const allText = [...p.givens, ...p.steps.map(s => s.math)].join(' ');
    assert.ok(!/[−-] ?1t²/.test(allText), `Seed ${seed} printed 1t²: ${allText}`);
    assert.ok(!/[−-] ?1t\b/.test(allText), `Seed ${seed} printed 1t: ${allText}`);
  }
  const html = Engine.formatMathHTML('3 + 6 + ... + 3n = (3/2)n(n + 1)');
  assert.ok(html.includes('<span class="m-group">('), 'Parenthesised fraction is wrapped in .m-group');
  assert.ok(html.includes('<span class="m-frac">'), 'Fraction renders semantically');
});

test('availableInstruments hides Argand locus on AS Quadratics while keeping it on Complex Numbers', () => {
  const quad = Content.generate('quadratic', 2, 11);
  const quadInst = EMScene.availableInstruments(quad).map(i => i.id);
  assert.ok(!quadInst.includes('argand'), 'AS Quadratics must not offer Argand locus');
  assert.ok(quadInst.includes('sketch-deriv') && quadInst.includes('secant'));

  const complexProblem = {
    sectionId: '9709-3.9',
    group: 'Pure',
    givens: ['z = 2 + 3i'],
    scene: { kind: 'vectors', params: { complex: true }, curves: [{ fn: x => x }] }
  };
  const complexInst = EMScene.availableInstruments(complexProblem).map(i => i.id);
  assert.ok(complexInst.includes('argand'), 'Complex Numbers keeps Argand locus');
});

test('Pillar G: buildStrategicComparison provides distinct valid strategies and trap across domains', () => {
  const problems = [
    Content.generate('quadratic', 2, 7),
    { group: 'Mechanics', sectionId: '9709-4.3', answers: [{ label: 'Speed' }], steps: [{ id: 's1', math: 'F = ma', explanation: 'Newton II' }], scene: { kind: 'force' } },
    { group: 'Statistics', sectionId: '9709-5.3', answers: [{ label: 'Probability' }], steps: [{ id: 's1', math: 'z = (x - μ)/σ', explanation: 'Standardise' }], scene: { kind: 'distribution' } },
    { group: 'Pure', sectionId: '9231-1.3', answers: [{ label: 'Determinant' }], steps: [{ id: 's1', math: 'det(M) = ad - bc', explanation: 'Area factor' }], scene: { kind: 'vectors' } },
    { group: 'Pure', sectionId: '9709-2.2', answers: [{ label: 'Time' }], steps: [{ id: 's1', math: 'ln(y) = kt', explanation: 'Take logs' }], scene: { kind: 'decay' } }
  ];

  for (const prob of problems) {
    const sc = Engine.buildStrategicComparison(prob);
    assert.ok(sc && sc.methods.length === 2);
    assert.equal(sc.strategyChoices.length, 3);
    assert.equal(sc.validStrategyIds.length, 2);
    assert.ok(sc.strategyChoices.some(c => !sc.validStrategyIds.includes(c.id)), 'Includes a clear trap choice');
    assert.ok(sc.methods[0].whenBest && sc.methods[1].tradeOff);
    assert.ok(sc.methods[1].steps.length >= 2);
  }
});

test('Pillar H: buildConditionRevision & verifyConditionRevision grade exact, partial, missed, and false-positive diagnoses', () => {
  const quad = Content.generate('quadratic', 2, 13);
  const rev = Engine.buildConditionRevision(quad, 13);
  assert.ok(rev && rev.brokenStepIds.length >= 1 && rev.survivingStepIds.length >= 1);

  const empty = Engine.verifyConditionRevision(rev, []);
  assert.equal(empty.kind, 'incomplete');

  const exact = Engine.verifyConditionRevision(rev, rev.brokenStepIds);
  assert.equal(exact.ok, true);
  assert.equal(exact.kind, 'exact');
  assert.equal(exact.errorCode, null);

  const partial = Engine.verifyConditionRevision(rev, [rev.brokenStepIds[0]]);
  if (rev.brokenStepIds.length > 1) {
    assert.equal(partial.ok, false);
    assert.equal(partial.errorCode, 'condition-revision');
    assert.ok(partial.missed.length >= 1);
  }

  const falsePos = Engine.verifyConditionRevision(rev, [...rev.brokenStepIds, ...rev.survivingStepIds]);
  assert.equal(falsePos.ok, false);
  assert.equal(falsePos.errorCode, 'condition-revision');
  assert.equal(falsePos.falsePositives.length, rev.survivingStepIds.length);
});

test('Pillar I: buildStepJustificationChallenge & verifyStepJustification test causal step principles', () => {
  const quad = Content.generate('quadratic', 2, 21);
  const ch = Engine.buildStepJustificationChallenge(quad, 21);
  assert.ok(ch && ch.options.length === 3);
  assert.ok(ch.options.some(o => o.id === ch.correctId));

  const right = Engine.verifyStepJustification(ch, ch.correctId);
  assert.equal(right.ok, true);

  const wrongOpt = ch.options.find(o => o.id !== ch.correctId);
  const wrong = Engine.verifyStepJustification(ch, wrongOpt.id);
  assert.equal(wrong.ok, false);
  assert.ok(wrong.message.includes('Not quite'));
});

test('Mind’s Eye Stage 2 supports backward-compatible 3/3 grading and 4/4 Mental Streaming with dual-curve comparison', () => {
  const quad = Content.generate('quadratic', 2, 5);
  const ch = Engine.buildMindsEyeChallenge(quad, 5);
  assert.ok(ch.streaming && Array.isArray(ch.streaming.options) && ch.streaming.options.length >= 2);

  // Backward-compatible 3-part grading
  const r3 = Engine.verifyMindsEye(ch, { shape: ch.trueShape, landmarkU: ch.trueLandmarkU, midSign: ch.trueMidSign });
  assert.equal(r3.ok, true);
  assert.equal(r3.score, 3);
  assert.equal(r3.total, 3);
  assert.equal(r3.streamingOk, null);
  assert.equal(r3.streamingComparison, null);

  // Stage 2 4-part Mental Streaming grading
  const r4 = Engine.verifyMindsEye(ch, {
    shape: ch.trueShape,
    landmarkU: ch.trueLandmarkU,
    midSign: ch.trueMidSign,
    streamingChoice: ch.streaming.correctId
  });
  assert.equal(r4.ok, true);
  assert.equal(r4.score, 4);
  assert.equal(r4.total, 4);
  assert.equal(r4.streamingOk, true);
  assert.ok(r4.streamingComparison && Array.isArray(r4.streamingComparison.curves));
  assert.ok(typeof r4.streamingExplain === 'string' && r4.streamingExplain.length > 10);
});

test('Curriculum cleanByMode tracks all 10 modes and DIAGNOSTIC_META includes new codes', () => {
  const ev = Curriculum.emptyEvidence();
  for (const m of ['arrange', 'select', 'complete', 'solve', 'critique', 'counterexample', 'synthesize', 'proof', 'synoptic', 'mindseye']) {
    assert.equal(ev.cleanByMode[m], 0, `cleanByMode includes ${m}`);
  }
  assert.ok(Curriculum.DIAGNOSTIC_META['condition-revision']);
  assert.ok(Curriculum.DIAGNOSTIC_META['strategy-mismatch']);
});

test('EMScene full-canvas synthesis studio & all studioVisual kinds preserve exact single clip-rect invariant', () => {
  const quad = Content.generate('quadratic', 2, 3);
  const { canvas, drawn } = fakeCanvas();
  const scene = EMScene.create(canvas);
  scene.setProblem(quad);

  // 1. Full-canvas Synthesis Studio (curve-fit, force-equilibrium, matrix-fit)
  drawn.rectangles.length = 0;
  scene.setSynthesisOverlay({
    kind: 'curve-fit',
    domain: { xMin: -2, xMax: 6, yMin: -4, yMax: 12 },
    fn: x => 8 - (x - 2) ** 2,
    targetPins: [{ x: 2, y: 8, label: 'Peak (2, 8)' }]
  });
  assert.equal(drawn.rectangles.length, 1, 'Synthesis curve-fit uses exactly 1 clip rect');

  drawn.rectangles.length = 0;
  scene.setSynthesisOverlay({
    kind: 'force-equilibrium',
    force: { f1: [-6, 8], f2: [6, 8], weight: 16, resultant: [0, 0], mag: 0 }
  });
  assert.equal(drawn.rectangles.length, 1, 'Synthesis force-equilibrium uses exactly 1 clip rect');

  drawn.rectangles.length = 0;
  scene.setSynthesisOverlay({ kind: 'matrix-fit', matrix: [[1.5, 0.5], [0, 2]] });
  assert.equal(drawn.rectangles.length, 1, 'Synthesis matrix-fit uses exactly 1 clip rect');

  // 2. All studioVisual renderers
  scene.setSynthesisOverlay(null);
  const visuals = [
    { kind: 'synoptic-curve', label: 'f(x)', xMin: 0, xMax: 6, yMin: 0, yMax: 20, fn: x => 16 - (x - 3) ** 2, markerX: 3, shadeArea: [0, 3], revealed: true },
    { kind: 'synoptic-normal', label: 'N(100, 10²)', mu: 100, sigma: 10, threshold: 112, revealed: true },
    { kind: 'synoptic-vectors', a: [2, 1, 2], b: [1, 2, -2], revealed: true },
    { kind: 'synoptic-matrix', matrix: [[2, 1], [1, 3]], revealed: true },
    { kind: 'counterexample', challenge: { claim: '(a+b)² = a²+b²', variables: [{ name: 'a', domain: 'real' }] }, result: { ok: true, lhs: 25, rhs: 13 } },
    { kind: 'proof', challenge: { method: 'induction', methodLabel: 'Induction', theorem: 'Σ3r = (3/2)n(n+1)', slots: [{ heading: 'Base case', options: [{ id: 'ok', text: 'n = 1: 3 = 3' }] }] }, picks: ['ok'], result: { slotResults: [{ ok: true }] } }
  ];

  for (const vis of visuals) {
    drawn.rectangles.length = 0;
    scene.setStudioVisual(vis);
    assert.equal(scene.getState().hasStudioVisual, true);
    assert.equal(drawn.rectangles.length, 1, `studioVisual ${vis.kind} uses exactly 1 clip rect`);
  }

  scene.setStudioVisual(null);
  assert.equal(scene.getState().hasStudioVisual, false);
  scene.destroy();
});

test('Vision §8 canonical streaming: Var(kX) = k²σ² vs Var(X₁ + ... + Xₖ) = kσ² on 9709-6.2', () => {
  const s2Topic = Content.TOPICS.find(t => t.section === '9709-6.2');
  assert.ok(s2Topic, '9709-6.2 topic exists');
  const prob = Content.generate(s2Topic.id, 2, 11);
  const variation = Engine.buildDomainVariation(prob);
  assert.ok(variation, 'domain variation generated for 9709-6.2');
  assert.match(variation.title, /scaling one variable|kX/i);
  assert.equal(variation.correctPrediction, 'quad-vs-linear');
  const res = variation.evaluate(2);
  assert.equal(res.curves.length, 2, 'plots both scaled kX and independent sum curves');
  assert.match(res.metrics[0].label, /Var\(2X\)/);
  assert.match(res.metrics[1].label, /Var\(ΣX/);
});

test('New Counterexample conjectures disprove Var(aX+b)=aVar(X)+b and f(g(x))=g(f(x)) and catch coincidences', () => {
  // Variance linearity conjecture
  let ceVar = null;
  for (let seed = 1; seed <= 12; seed++) {
    const c = Engine.buildCounterexampleChallenge({ sectionId: '9709-6.2', group: 'Statistics' }, seed);
    if (c.id === 'ce-variance-scale') { ceVar = c; break; }
  }
  assert.ok(ceVar, 'ce-variance-scale available on 9709-6.2');
  const varCoinc = Engine.verifyCounterexample(ceVar, { a: '1', b: '0' });
  assert.equal(varCoinc.ok, false);
  assert.equal(varCoinc.kind, 'coincidence');
  const varDisproof = Engine.verifyCounterexample(ceVar, { a: '2', b: '3' });
  assert.equal(varDisproof.ok, true);
  assert.equal(varDisproof.lhs, 4);
  assert.equal(varDisproof.rhs, 5);

  // Composition commutativity conjecture (echoing Vision §8: f(g(2))=15 vs g(f(2))=28)
  let ceComp = null;
  for (let seed = 1; seed <= 12; seed++) {
    const c = Engine.buildCounterexampleChallenge({ sectionId: '9709-1.2', group: 'Pure' }, seed);
    if (c.id === 'ce-composition-commute') { ceComp = c; break; }
  }
  assert.ok(ceComp, 'ce-composition-commute available on 9709-1.2');
  const compDisproof = Engine.verifyCounterexample(ceComp, { x: '2' });
  assert.equal(compDisproof.ok, true);
  assert.equal(compDisproof.lhs, 15);
  assert.equal(compDisproof.rhs, 28);
});

test('Branching Synoptic Investigations cover 8 domains including trig waves and series with ECF on Part (c) shifts', () => {
  const trigInv = Engine.buildSynopticInvestigation({ sectionId: '9709-1.5', group: 'Pure', topicId: 'trig' }, 3);
  assert.equal(trigInv.id, 'syn-trig-wave');
  assert.ok(trigInv.parts[2].branchTag, 'Part (c) has explicit condition-shift branch tag');
  // Deliberately enter wrong R in Part (a) and carry it consistently into Part (b) & shifted Part (c)
  const wrongR = trigInv.parts[0].exactValue + 2;
  const baseC = trigInv.parts[1].exactValue - trigInv.parts[0].exactValue;
  const ecfCheck = Engine.verifySynopticInvestigation(trigInv, {
    a: String(wrongR),
    b: String(baseC + wrongR),
    c: String((baseC + 2) - wrongR / 2)
  });
  assert.equal(ecfCheck.ecfCount, 2, 'ECF method marks awarded across both Part (b) and shifted Part (c)');

  const serInv = Engine.buildSynopticInvestigation({ sectionId: '9709-1.6', group: 'Pure', topicId: 'geometric' }, 5);
  assert.equal(serInv.id, 'syn-series-growth');
  assert.ok(serInv.parts[2].branchTag);
  const exactSer = Engine.verifySynopticInvestigation(serInv, {
    a: String(serInv.parts[0].exactValue),
    b: String(serInv.parts[1].exactValue),
    c: String(serInv.parts[2].exactValue)
  });
  assert.equal(exactSer.ok, true);
  assert.equal(exactSer.exactCount, 3);
});

test('Expanded 12-domain buildStrategicComparison & buildConditionRevision provide bespoke strategies and assumption shifts', () => {
  const cases = [
    ['functions', 'sequential', 'rev-composition-order'],
    ['trigonometry', 'identity', 'rev-trig-units'],
    ['geometric', 'closed-form', 'rev-series-divergence'],
    ['integration', 'antiderivative', 'rev-signed-area'],
    ['exponential', 'log-linearise', 'rev-exp-boundary'],
    ['iteration', 'fixed-point', 'rev-iteration-diverge']
  ];
  for (const [topicId, expectedRec, expectedRev] of cases) {
    const prob = Content.generate(topicId, 2, 7);
    const comp = Engine.buildStrategicComparison(prob);
    assert.equal(comp.recommendedId, expectedRec, `${topicId} uses bespoke strategy ${expectedRec}`);
    assert.equal(comp.methods.length, 2);
    const rev = Engine.buildConditionRevision(prob, 7);
    assert.equal(rev.id, expectedRev, `${topicId} uses bespoke condition shift ${expectedRev}`);
    assert.ok(rev.brokenStepIds.length >= 1 && rev.survivingStepIds.length >= 1);
  }
});

test('4-dimension DAG-backed ICAP buildStepJustificationChallenge rotates across principle, dependency, consequence, and assumption', () => {
  const quad = Content.generate('quadratic', 2, 3);
  const seenDims = new Set();
  for (let seed = 1; seed <= 25; seed++) {
    const ch = Engine.buildStepJustificationChallenge(quad, seed);
    assert.ok(ch && ch.badge && ch.options.length >= 3);
    seenDims.add(ch.dimension);
    const okRes = Engine.verifyStepJustification(ch, ch.correctId);
    assert.equal(okRes.ok, true);
    const wrongOpt = ch.options.find(o => o.id !== ch.correctId);
    const badRes = Engine.verifyStepJustification(ch, wrongOpt.id);
    assert.equal(badRes.ok, false);
  }
  assert.ok(seenDims.has('principle') && seenDims.has('dependency') && seenDims.has('consequence') && seenDims.has('assumption'),
    `Expected all 4 ICAP dimensions, got: ${[...seenDims].join(', ')}`);
});

test('Curriculum.summarizeHabitsProfile computes honest 6-dimension evidence counts without fake scores', () => {
  const empty = Curriculum.summarizeHabitsProfile({}, [], []);
  assert.equal(empty.length, 6);
  assert.ok(empty.every(h => h.status === 'Not yet evidenced' && h.count === 0));

  const populated = Curriculum.summarizeHabitsProfile({
    quadratic: {
      records: [
        { mode: 'arrange', outcome: 'clean', day: '2026-12-05', mixedReview: false },
        { mode: 'critique', outcome: 'clean', day: '2026-12-05', mixedReview: false },
        { mode: 'mindseye', outcome: 'clean', day: '2026-12-05', mixedReview: false },
        { mode: 'proof', outcome: 'clean', day: '2026-12-06', mixedReview: false },
        { mode: 'solve', outcome: 'clean', day: '2026-12-06', mixedReview: true, methodReview: 'checked' }
      ]
    }
  }, [], [{ reflection: 'Doubling u quadrupled the climb while h0 stayed fixed.' }]);
  assert.equal(populated.find(h => h.id === 'structure').count, 1);
  assert.equal(populated.find(h => h.id === 'diagnosis').count, 1);
  assert.equal(populated.find(h => h.id === 'streaming').count, 2);
  assert.equal(populated.find(h => h.id === 'synthesis').count, 1);
  assert.equal(populated.find(h => h.id === 'independent').count, 2);
  assert.equal(populated.find(h => h.id === 'retention').count, 2);
});

