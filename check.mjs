import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateResearch, comparisonView, journalView } from './app.js';
import { chapters, experimentState, motionAllowed, flowFrame, sceneDuration, handoffDuration, loopPhase } from './experiments.js';

const root = dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(readFileSync(resolve(root, 'research.json'), 'utf8'));
assert.equal(validateResearch(data), data);
assert.deepEqual(data.comparison.variants.map(({ prefill, decode, ttft }) => [prefill, decode, ttft]), [[729.573, 35.701, 2.759], [817.766, 36.866, 2.469]]);
assert.deepEqual([data.comparison.promptTokens, data.comparison.outputTokens, data.comparison.requestsPerVariant], [1955, 512, 3]);
assert.equal(data.snapshot, '2026-11-19T08:20:32Z');
assert.equal(data.reviewedThrough, '2026-11-25T02:03:58Z');
assert.equal(data.latestPublishedRevision, '616e57125ea497cc91df657a684d279df7f06687');
assert.equal(data.latestPublishedBranch, 'fix/per-user-qualification');
assert.equal(data.journal.length, 123);
assert.equal(data.sources.length, 110);
assert.deepEqual(data.journal.filter(entry => entry.track !== 'ctrl').slice(0, 3).map(entry => entry.id), ['inkling-aligned-w4-screen', 'inkling-w4-only-failure', 'inkling-aligned-screen']);
assert.deepEqual(data.tracks.map(track => track.id), ['qwen', 'inkling', 'ctrl', 'shared']);
assert.equal(data.tracks.find(track => track.id === 'qwen').reviewedThrough, data.reviewedThrough);
assert.equal(data.tracks.find(track => track.id === 'inkling').reviewedThrough, '2026-12-01T21:58:42Z');
assert.equal(data.comparison.track, 'qwen');
assert.equal(data.tracks.find(track => track.id === 'ctrl').reviewedThrough, '2026-12-07T18:44:39Z');
const ctrlIds = ['ctrl-concurrency', 'ctrl-timing-correction', 'ctrl-tp-screen', 'ctrl-native-quants', 'ctrl-proxy-screen'];
assert.deepEqual(data.journal.filter(entry => !['ctrl-upstream-cache', 'ctrl-capacity-c2', 'ctrl-capacity-c1', 'ctrl-http-tp2', 'ctrl-preview-tp2', 'ctrl-admission-capacity', 'ctrl-cache-fixed', 'ctrl-release-tp2', 'ctrl-preview-tp1', 'ctrl-long-cache', 'ctrl-long-64k', 'ctrl-cache-clamp'].includes(entry.id)).slice(0, 5).map(entry => entry.id), ctrlIds);
assert.equal(data.journal.filter(entry => entry.track === 'ctrl').length, 17);
assert.equal(data.journal.filter(entry => entry.track !== 'ctrl').length, 106);
assert.deepEqual(journalView(data.journal, 'measured', true, 'ctrl').visibleIds, ['ctrl-capacity-c1', 'ctrl-http-tp2', 'ctrl-preview-tp2', 'ctrl-preview-tp1', 'ctrl-release-tp2', 'ctrl-cache-fixed', 'ctrl-long-64k', 'ctrl-long-cache', 'ctrl-concurrency', 'ctrl-native-quants', 'ctrl-proxy-screen']);
assert.deepEqual(journalView(data.journal, 'investigating', true, 'ctrl').visibleIds, ['ctrl-upstream-cache', 'ctrl-capacity-c2', 'ctrl-admission-capacity', 'ctrl-cache-clamp', 'ctrl-timing-correction', 'ctrl-tp-screen']);
assert.deepEqual(journalView(data.journal, 'next', false, 'ctrl'), { visibleIds: [], total: 0 });
for (const [id, observed, limits] of [
  ['ctrl-native-quants', ['23:28:38Z / 23:39:06Z / 23:45:45Z', 'one active B70', '14 / 18 tokens', '128 fixed outputs', '12 measured requests plus six warmups', 'Each request starts a fresh process', '187.182289', '179.576598', '174.232825', 'dense 4b', '3/3b, 3/4b or 4/4b'], ['quality_verified false', '120 / 1', '128 / 1', 'not another repetition', 'not independent experiment reproduction', 'session-only format review', 'xebit_qwen4/1', 'hf_int4_g16', 'No plugin revision or rejection artifact is independently inspected', 'not a universal vLLM incompatibility claim', 'Native XeBit and BF16 vLLM qualification remain separate', 'did not recognize the qwen4 pre-tokenizer', 'No local failure export', 'restoration verification was still pending', 'No GGUF speed or universal llama.cpp incompatibility', 'Large-chat Terrabeam tests remain preparation']],
  ['ctrl-tp-screen', ['23:52:02Z', '215.981433', '158.693148', '12 common tokens', '23:53:41Z', 'peer barrier timeout on rank 0', 'Zero recorded warmups, zero measured requests'], ['not zero tok/s', 'not a counterbalanced', 'not present health']],
  ['ctrl-proxy-screen', ['23:31:49Z', '27 measured responses plus nine warmups', '45 / 2,255 / 8,833', 'one continuously running engine', '+0.02% / +0.04% / -0.19%', '-0.06% / -0.03% / +0.16%', 'positive drafted counters'], ['HTTP token IDs are not verified', 'Pass-through only', 'SSE events are not individual tokens']],
  ['ctrl-concurrency', ['00:11:36Z', 'two active B70s', '54 / 108 / 216', '18 / 36 / 72', '499.810062', '63.01 / 28.63 / 16.33', '0.3461 / 2.7707 / 9.2809', '28 overlapping SSE stream pairs', 'zero drafted tokens'], ['Exact start/end boundaries are not saved', 'before thread-pool/barrier creation', 'not a pure barrier-to-last-response interval', 'no solo-versus-batch exactness gate', 'not a B70 hardware ceiling']],
  ['ctrl-timing-correction', ['before_failed true', 'after_passed true', 'measured_binary_changed false', '0.39216%', 'open and unmerged', 'disables MTP when logprobs are requested'], ['not rerun by the website', 'not a new model outcome', 'no GGUF or preview benchmark']]
]) {
  const entry = data.journal.find(note => note.id === id);
  assert.equal(entry.track, 'ctrl');
  for (const value of observed) assert.ok(entry.observation.includes(value), `${id}: ${value}`);
  for (const value of limits) assert.ok(entry.limitation.includes(value), `${id}: ${value}`);
}
for (const [a, candidate, b, gain] of [
  [136.66242181005447, 187.18228938620618, 136.70230128756907, '36.95'],
  [131.6971560104947, 179.57659767033317, 131.68100007358538, '36.36'],
  [134.837977923869, 174.2328248406427, 135.22413874249457, '29.03'],
  [158.47810905366907, 215.9814325451208, 158.90818792502859, '36.10']
]) assert.equal(((candidate / ((a + b) / 2) - 1) * 100).toFixed(2), gain);
assert.equal(((215.9814325451208 / 187.18228938620618 - 1) * 100).toFixed(2), '15.39');
assert.equal(((256 / 255 - 1) * 100).toFixed(5), '0.39216');
for (const [a, proxy, b, change] of [
  [206.55466813549987, 206.58980985635932, 206.5329197275385, '0.02'],
  [156.88542442121582, 156.92307692307693, 156.8333200076264, '0.04'],
  [149.86864454096116, 149.4514253563391, 149.5969681681118, '-0.19'],
  [1.2778804642148316, 1.2768714516423643, 1.2774908980354667, '-0.06'],
  [1.98931581992656, 1.9878014051355422, 1.9874181258492172, '-0.03'],
  [3.2856563362292945, 3.2930324212647974, 3.289671005681157, '0.16']
]) assert.equal(((proxy / ((a + b) / 2) - 1) * 100).toFixed(2), change);
assert.equal(3 * 2 * 2, 12);
assert.equal(3 * 2, 6);
for (const [users, measured, warmups] of [[1, 27, 9], [2, 54, 18], [4, 108, 36], [8, 216, 72]]) {
  assert.equal(3 * 3 * 3 * users, measured);
  assert.equal(3 * 3 * users, warmups);
}
assert.equal(8 * 7 / 2, 28);
assert.equal(Math.ceil(0.95 * 8), 8);
const longIds = ['ctrl-cache-clamp', 'ctrl-long-64k', 'ctrl-long-cache'];
assert.deepEqual(data.journal.slice(9, 12).map(entry => entry.id), longIds);
ctrlIds.push(...longIds);
for (const [id, category, observed, limits] of [
  ['ctrl-long-cache', 'measured', ['03:06:23Z', '03:19:44Z', '03:30:29Z', '75 measured requests plus 27 excluded warmups', '30,289-31,341', '3,189-4,074', '4.522552 / 0.382145', '0.340355 / 0.377832', '28,672', 'window-only 9/15'], ['not natural interactive chats', '250 measured requests and 81 excluded warmups', '357 payload', 'not a run-wide memory peak', 'not normalized decode performance']],
  ['ctrl-long-64k', 'measured', ['03:45:27Z', 'two active B70s', '61,094-62,196', '2,924-4,640', '75 measured requests plus 27 excluded', '10.910903 /10.951893', '0.805559 /0.842535', '0.476508 /0.560467', '0.533614 /0.613310', '0.821838 /0.874421', '0.944898 /0.982668', '59,392', 'ledger-window15/12', 'ingestion15ms/recall281ms'], ['follow-up AND growth are faster', 'not strict15/15', 'misses12/15', '6-45outputs', 'no run-wide resource-peak assurance']],
  ['ctrl-cache-clamp', 'investigating', ['03:59:34Z', '8,192MiB', 'effective4,096MiB', '33measured-phase requests', '13excluded warmups', 'all seven', '208,566-byte', '80payload'], ['No valid larger-effective-cache control', 'partial stream is not a completed response', 'latest completed long-chat measurement remains03:45:27Z']]
]) {
  const note = data.journal.find(entry => entry.id === id);
  assert.equal(note.category, category);
  assert.equal(note.track, 'ctrl');
  for (const value of observed) assert.ok(note.observation.includes(value), `${id}: ${value}`);
  for (const value of limits) assert.ok(note.limitation.includes(value), `${id}: ${value}`);
}
assert.equal(5 * 5 * 3, 75);
assert.equal((5 + 4) * 3, 27);
assert.equal(25 + 3 * 75, 250);
assert.equal(3 * 27, 81);
assert.equal(5 + 10 + 8 + 5 + 5, 33);
assert.equal(15 - 3, 12);
for (const [first, wall, expectedFirst, expectedWall] of [
  [5.140970611013472, 5.190119883976877, '5.141', '5.190'],
  [0.6999825108796358, 0.7456216686405241, '0.700', '0.746'],
  [0.3563164700753987, 0.4241177127696574, '0.356', '0.424'],
  [0.4314535828307271, 0.49647559924051166, '0.431', '0.496'],
  [0.3403554321266711, 0.3778322930447757, '0.340', '0.378'],
  [0.4228172921575606, 0.4571033990941942, '0.423', '0.457'],
  [0.773500164039433, 0.8408767017535865, '0.774', '0.841'],
  [0.5658339140936732, 0.6297911969013512, '0.566', '0.630'],
  [10.910902535077184, 10.951893057208508, '10.911', '10.952'],
  [0.8055585059337318, 0.8425346380099654, '0.806', '0.843'],
  [0.4765081820078194, 0.5604665619321167, '0.477', '0.560'],
  [0.5336137181147933, 0.6133103291504085, '0.534', '0.613'],
  [10.090774805285037, 10.121427109930664, '10.091', '10.121'],
  [0.7326481901109219, 0.7594754621386528, '0.733', '0.759'],
  [0.8218376003205776, 0.8744210163131356, '0.822', '0.874'],
  [0.9448982179164886, 0.9826684668660164, '0.945', '0.983']
]) {
  assert.equal(first.toFixed(3), expectedFirst);
  assert.equal(wall.toFixed(3), expectedWall);
  assert.ok(wall >= first);
}
assert.ok(0.4765081820078194 < 0.5336137181147933);
assert.ok(0.8218376003205776 < 0.9448982179164886);
assert.ok(4.522552000358701 > 0.3821451747789979);
assert.ok(0.3403554321266711 < 0.4228172921575606);
for (const id of ['ctrl-native-quants', 'ctrl-proxy-screen', 'ctrl-concurrency', 'ctrl-timing-correction']) assert.match(data.journal.find(n => n.id === id).next, /Later update: separately exported long-chat replays/);

const cacheNativeIds = ['ctrl-preview-tp1', 'ctrl-release-tp2', 'ctrl-cache-fixed'];
assert.deepEqual(data.journal.slice(6, 9).map(entry => entry.id), cacheNativeIds);
ctrlIds.push(...cacheNativeIds);
for (const [id, observed, limits] of [
  ['ctrl-cache-fixed', ['04:23:00Z', '78158023', 'All15expected startup logs', '8,192MiB', '75measured requests and27disjoint', 'four distinct questions', '0.439673/0.470337', '1.218370/1.272476', '0.751185/0.777941', '48.25%', '59,392tokens in all three', 'all30direct/pass-through', '352,288bytes', '154payloads'], ['different engine build', 'not an alternating', 'follow-up AND revisit are faster', 'regresses growth', 'PR42 open/unmerged', 'Build metadata retains an older timestamp']],
  ['ctrl-release-tp2', ['04:31:45Z', '04:40:19Z', '24/12combined', '219.501340', '158.146591', '+38.80%', '211.045136', '163.366283', '+29.19%', '1common token', '78payloads'], ['not cross-quant quality equivalence', 'statistically decisive ranking', 'Original engine results must not be relabeled']],
  ['ctrl-preview-tp1', ['04:46:46Z', '04:53:44Z', '05:01:01Z', '36/18total', '180.358115', '183.472751', '178.837025', '35.81%/39.10%/32.41%', 'common prefixes20/15tokens', 'different weights', '113,968/113,981/113,936'], ['cannot be pooled', 'No completed PreviewTP2 export', 'quality_verified false', 'scores_verified false']]
]) {
  const note = data.journal.find(n => n.id === id);
  assert.equal(note.track, 'ctrl');
  assert.equal(note.category, 'measured');
  for (const value of observed) assert.ok(note.observation.includes(value), `${id}: ${value}`);
  for (const value of limits) assert.ok(note.limitation.includes(value), `${id}: ${value}`);
}
for (const [a, candidate, b, gain] of [
  [158.3758986591901, 219.50133953620298, 157.9172833261659, '38.80'],
  [163.31914244985518, 211.0451357838119, 163.41342328825925, '29.19'],
  [132.6771035712722, 180.35811513957196, 132.92083661057302, '35.81'],
  [131.88491960748115, 183.47275077418544, 131.90646568051994, '39.10'],
  [135.03360660497165, 178.83702541366097, 135.0942972360713, '32.41']
]) assert.equal(((candidate / ((a + b) / 2) - 1) * 100).toFixed(2), gain);
assert.equal(((219.50133953620298 / 215.9814325451208 - 1) * 100).toFixed(2), '1.63');
assert.equal((10.090774805285037 / 0.4396732901223004).toFixed(2), '22.95');
assert.equal(((1.2183695673011243 / 0.8218376003205776 - 1) * 100).toFixed(2), '48.25');
assert.equal(250 + 75, 325);
assert.equal(81 + 27, 108);
assert.equal(154 + 5 * 78, 544);
for (const [first, wall, expectedFirst, expectedWall] of [
  [10.877658172976226, 10.919573999941349, '10.878', '10.920'],
  [0.8076627380214632, 0.8449111510999501, '0.808', '0.845'],
  [0.47105589136481285, 0.5545168500393629, '0.471', '0.555'],
  [0.532928423024714, 0.6150906961411238, '0.533', '0.615'],
  [0.4396732901223004, 0.47033672919496894, '0.440', '0.470'],
  [0.751185002271086, 0.7779411640949547, '0.751', '0.778'],
  [1.2183695673011243, 1.2724757282994688, '1.218', '1.272'],
  [0.9833321189507842, 1.0204052962362766, '0.983', '1.020']
]) {
  assert.equal(first.toFixed(3), expectedFirst);
  assert.equal(wall.toFixed(3), expectedWall);
}
assert.ok(0.4396732901223004 < 0.751185002271086);
assert.ok(0.47105589136481285 < 0.532928423024714);
assert.ok(1.2183695673011243 > 0.9833321189507842);
assert.match(data.journal.find(n => n.id === 'ctrl-cache-clamp').next, /does not rehabilitate the earlier clamped partial run/);
assert.match(data.journal.find(n => n.id === 'ctrl-native-quants').next, /Earlier preview-unmeasured wording is historical/);

const latestCtrlIds = ['ctrl-preview-tp2', 'ctrl-admission-capacity'];
assert.deepEqual(data.journal.slice(4, 6).map(n => n.id), latestCtrlIds);
ctrlIds.push(...latestCtrlIds);
for (const [id, category, observed, limits] of [
  ['ctrl-preview-tp2', 'measured', ['05:08:57Z', '05:18:45Z', '05:29:01Z', '36measured/18warmups', 'All54rows', '209.644472', '213.976626', '220.545655', '31.84%/34.83%/34.66%', '-1.20%/-0.82%/+0.21%', '237payload', '144measured requests and72warmups'], ['not cross-checkpoint or TP1/TP2 equivalence', 'quality_verified false', 'not completed HTTP/concurrency', 'not live health']],
  ['ctrl-admission-capacity', 'investigating', ['three shards and912unique', 'tensor_payload_read false', '40,960,917,504bytes', 'runtime_qualified false', 'No independent outcome timestamp', 'Final completion and restoration remain unverified', 'host-only capacity harness', 'no staging or hardware capacity run'], ['does not prove payload integrity', 'No new measured 32K user-capacity number', 'not be counted as simultaneous decoding slots', 'does not invalidate earlier saved successful restorations', 'pending executable regressions']]
]) {
  const note = data.journal.find(n => n.id === id);
  assert.equal(note.category, category);
  for (const value of observed) assert.ok(note.observation.includes(value), `${id}: ${value}`);
  for (const value of limits) assert.ok(note.limitation.includes(value), `${id}: ${value}`);
}
for (const [a, candidate, b, gain, drift] of [
  [159.97686345957447, 209.64447154153328, 158.05152590179242, '31.84', '-1.20'],
  [159.3496686654106, 213.97662552202019, 158.04083308649115, '34.83', '-0.82'],
  [163.60610635892726, 220.54565525520803, 163.95741913352768, '34.66', '0.21']
]) {
  assert.equal(((candidate / ((a + b) / 2) - 1) * 100).toFixed(2), gain);
  assert.equal(((b / a - 1) * 100).toFixed(2), drift);
}
assert.equal(((220.54565525520803 / 219.50133953620298 - 1) * 100).toFixed(2), '0.48');
assert.equal(12 * 12, 144);
assert.equal(12 * 6, 72);
assert.equal(78 + 81 + 78, 237);
assert.equal(128 * 160003584 * 2, 40960917504);
assert.equal(32512 + 256, 32768);
assert.match(data.journal.find(n => n.id === 'ctrl-preview-tp1').next, /Earlier missing-export wording is historical/);

const capacityIds = ['ctrl-upstream-cache', 'ctrl-capacity-c2', 'ctrl-capacity-c1', 'ctrl-http-tp2'];
assert.deepEqual(data.journal.slice(0, 4).map(n => n.id), capacityIds);
ctrlIds.push(...capacityIds);
for (const [id, category, observed, limits] of [
  ['ctrl-capacity-c1', 'measured', ['18:32:23Z', '18:41:55Z', '10measured/4warmups', '32,512rendered input tokens and256output tokens', '4.550880/5.925588', '2.288506/3.600930', 'same two disjoint', '16,384reused tokens', '18,432', '49payloads', '74payloads'], ['One observation per phase/arm', 'strict_correct', 'not ten incorrect answer lines', 'not SSD traffic', 'No deployment']],
  ['ctrl-capacity-c2', 'investigating', ['18:44:39Z', 'Four recorded direct requests plus two excluded', '4/4first answer lines', '3/4meet the no-stale-mention rule', 'failing request has0cached tokens', '8.184432/11.549946', '+2.46%', '+94.92%', '13.69x', '-19.55%', '12.61x', 'restoration and smoke pass'], ['no C2 pass-through', 'no four/eight-user expansion or retry', 'not p95/tail', 'not that stored field', 'last completed minus first submitted', 'not exact simultaneous decoding slots']],
  ['ctrl-http-tp2', 'measured', ['05:33:25Z', '27measured requests and9excluded warmups', '45/2,255/8,833', '1.120212', '2.426243', 'All36saved request timing records', 'positive spec_drafted', '53payloads'], ['Pass-through only', 'Full-burst outer boundaries were not saved', 'explicit proxy exit status/final process census is absent', 'numeric token IDs']],
  ['ctrl-upstream-cache', 'investigating', ['closed, not directly merged', 'v0.8.0', 'original failure (exit101)', 'three passing KV-disk tests', '49,590-byte', '24payloads', 'PR20 is verified open'], ['not new model performance', 'ownership race remains unresolved', 'not fsync/power-loss durability', 'does not advance the model cutoff']]
]) {
  const note = data.journal.find(n => n.id === id);
  assert.equal(note.category, category);
  for (const value of observed) assert.ok(note.observation.includes(value), `${id}: ${value}`);
  for (const value of limits) assert.ok(note.limitation.includes(value), `${id}: ${value}`);
}
for (const [candidate, control, change] of [
  [44.26646824270877, 43.20246472315198, '2.46'],
  [11.549946260871366, 5.925587848760188, '94.92'],
  [51.90970378639351, 64.52657903961403, '-19.55'],
  [22.16463619287407, 43.20246472315198, '-48.70']
]) assert.equal(((candidate / control - 1) * 100).toFixed(2), change);
assert.equal((0.27406204398721457 / 0.02002234710380435).toFixed(2), '13.69');
assert.equal((0.25037486338987947 / 0.01985128503292799).toFixed(2), '12.61');
assert.equal(((1.1194567820057273 + 1.1209672600962222) / 2).toFixed(6), '1.120212');
assert.equal(53 + 49 + 74 + 24, 200);
assert.equal(10 + 10 + 4, 24);
assert.equal(3 + 4 + 2, 9);
assert.ok(8240024576 < 8192 * 2 ** 20);
assert.ok(8109754368 < 8192 * 2 ** 20);
for (const id of ['ctrl-preview-tp2', 'ctrl-admission-capacity']) assert.match(data.journal.find(n => n.id === id).next, /recovered HTTP export verifies completed05:33:25Z/);

const w4Failure = data.journal.find(entry => entry.id === 'inkling-w4-only-failure');
const alignedW4 = data.journal.find(entry => entry.id === 'inkling-aligned-w4-screen');
assert.equal(w4Failure.category, 'investigating');
assert.equal(alignedW4.category, 'measured');
for (const value of ['20:59:07Z', 'no aligned target-path overrides', '31 recorded requests plus 18 excluded warmups', '44 output tokens', 'all six candidate decode warmups differ', 'jit_clean remains false', '423,681-byte', '42 payload files']) assert.ok(w4Failure.observation.includes(value), value);
assert.match(w4Failure.limitation, /Those setup stops must not be confused/);
for (const value of ['21:58:42Z', '81 measured requests', '27 excluded warmups', '53.387513 / 61.968334 / 53.379925', '53.383719', '16.0810%', '13.42% lower', '4.01% higher', '-14.59% to +46.91%', 'one of six regresses', '2,273.86 / 3,118.63 / 3,025.02', '1.70% / 1.87% / 0.40%', 'All nine measured records', 'All saved JIT gates pass', '689,642-byte', '47 payload files']) assert.ok(alignedW4.observation.includes(value), value);
for (const value of ['quality_verified false', 'performance_only true', 'not the mean per-prompt gain', 'does not isolate W4’s incremental benefit', 'percentage gains must not be added', 'not the earlier 53.75', 'not independent experiment reproduction']) assert.ok(alignedW4.limitation.includes(value), value);
const w4Control = (53.387512838306975 + 53.379925166341195) / 2;
assert.equal(((61.96833399464759 / w4Control - 1) * 100).toFixed(2), '16.08');
assert.equal(((1 - 4.208322858554311 / ((4.857579278061166 + 4.863979588029906) / 2)) * 100).toFixed(2), '13.42');
assert.equal(((0.07667299348395318 / ((0.07234299147967249 + 0.07509589346591383) / 2) - 1) * 100).toFixed(2), '4.01');
assert.equal((-14.588968938974045).toFixed(2), '-14.59');
for (const [candidate, control, loss] of [[2273.862566776092, 2313.0994647718253, '1.70'], [3118.626075224404, 3177.923480712298, '1.87'], [3025.016796502129, 3037.0950074642005, '0.40']]) assert.equal(((1 - candidate / control) * 100).toFixed(2), loss);
assert.equal(42 + 47, 89);
assert.equal(3 * (9 + 18), 81);
assert.match(data.journal.find(entry => entry.id === 'inkling-aligned-screen').next, /separate W4-plus-aligned bracket completed/);
const alignedScreen = data.journal.find(entry => entry.id === 'inkling-aligned-screen');
assert.equal(alignedScreen.category, 'measured');
assert.equal(alignedScreen.track, 'inkling');
for (const value of ['20:46:08Z', 'one active B70', 'Greedy A → aligned DSpark7 → greedy B', 'tensor tracing is off', '81 measured requests', '27 excluded warmups', '53.779870 / 61.348931 / 53.692752', '53.736311', '14.1666%', '12.14% lower', '2.02% higher', '-22.89% to +41.16%', 'one of six regresses', '2,256.62 / 3,115.81 / 3,027.89', '2.27% / 1.93% / 0.24%', 'All nine measured records', 'All saved JIT gates pass', '689,599-byte', '49 payload files']) assert.ok(alignedScreen.observation.includes(value), value);
for (const value of ['not a twofold gain', 'quality_verified false', 'performance_only true', 'ratio of arm medians', 'not the average per-prompt gain', 'not an isolated per-change benefit', 'not the older 53.75', 'no completed candidate outcome reviewed', '616e571']) assert.ok(alignedScreen.limitation.includes(value), value);
const alignedControl = (53.77987003762085 + 53.69275164127272) / 2;
assert.equal(((61.34893068094483 / alignedControl - 1) * 100).toFixed(2), '14.17');
assert.equal(((1 - 4.2453675685683265 / ((4.82665389997419 + 4.837252522469498) / 2)) * 100).toFixed(2), '12.14');
assert.equal(((0.07666395406704396 / ((0.07410686393268406 + 0.07618970691692084) / 2) - 1) * 100).toFixed(2), '2.02');
assert.equal(((41.449688498687934 / ((53.80108260508071 + 53.70860317528194) / 2) - 1) * 100).toFixed(2), '-22.89');
for (const [candidate, control, loss] of [[2256.622882145136, 2309.001221989759, '2.27'], [3115.814509552292, 3176.984845861136, '1.93'], [3027.8905951132137, 3035.131936460428, '0.24']]) assert.equal(((1 - candidate / control) * 100).toFixed(2), loss);
assert.equal(3 * (9 + 18), 81);
assert.equal(3 * (3 + 6), 27);
assert.equal(49 + 1, 50);
assert.ok(journalView(data.journal, 'measured', true, 'inkling').visibleIds.includes(alignedScreen.id));
assert.match(data.journal.find(entry => entry.id === 'inkling-combined-verified').next, /one-shot baseline recovery and smoke check passed/);
const combinedVerified = data.journal.find(entry => entry.id === 'inkling-combined-verified');
assert.equal(combinedVerified.category, 'investigating');
assert.equal(combinedVerified.track, 'inkling');
for (const value of ['04:20:06Z', '42 tokens', 'two output tokens', 'six recorded requests plus one warmup', 'three traces of 827', 'All 826 entries other than model/out', 'including final logits', 'target hidden-state shape, dtype and hash match', 'not literal equality', 'smoke command returned zero', '629,056-byte', '44 payload files', 'page refresh without a login prompt']) assert.ok(combinedVerified.observation.includes(value), value);
for (const value of ['not establish full-continuation equivalence', 'not current health', 'graceful baseline shutdown around 06:10 UTC', 'initiating cause unknown', 'no completed new restoration/smoke result', 'Do not label the old recorded restoration a failure', 'session-only', 'cutoff follows the latest saved diagnostic result']) assert.ok(combinedVerified.limitation.includes(value), value);
assert.equal(3 + 3, 6);
assert.equal(827 - 1, 826);
assert.equal(44 + 1, 45);
assert.match(data.journal.find(entry => entry.id === 'inkling-combined-candidate-report').status, /Historical/);
assert.match(data.journal.find(entry => entry.id === 'inkling-combined-candidate-report').next, /archive now verifies.*completion, restoration and smoke pass/);
const biasFixtures = data.journal.find(entry => entry.id === 'inkling-bias-fixtures');
const combinedCandidate = data.journal.find(entry => entry.id === 'inkling-combined-candidate-report');
for (const entry of [biasFixtures, combinedCandidate]) {
  assert.equal(entry.category, 'investigating');
  assert.equal(entry.track, 'inkling');
  assert.ok(!journalView(data.journal, 'measured', true, 'inkling').visibleIds.includes(entry.id));
}
for (const value of ['03:52:15Z / 03:57:12Z', '04:07:20Z / 04:13:00Z', '42-input/two-output', '24 recorded requests plus four warmups', '827 ordered entries', 'entry 222', 'only the relative-bias field differs', 'one of 1,032', '0.0001220703125', '8600/128/1', '8600/16/1', '3072/128/1', '384/16/1', '563,555-byte', '1,052,982-byte', '73 and 77 verified payload']) assert.ok(biasFixtures.observation.includes(value), value);
for (const value of ['changes both kernel choice and tensor layout', 'not every internal state', 'not a model accuracy score', 'not the later unexported combined candidate']) assert.ok(biasFixtures.limitation.includes(value), value);
assert.equal(24 * 43, 1032);
assert.equal(2 ** -13, 0.0001220703125);
assert.equal(73 + 77, 150);
for (const value of ['reportedly matches greedy', 'auxiliary hidden-state structure', 'not an inspected local candidate archive', 'HTTP 401', 'not verified final baseline restoration or exported', '196 passed, two skipped']) assert.ok(combinedCandidate.observation.includes(value), value);
for (const value of ['Do not claim the latest baseline is restored or healthy', 'unexported segment', 'session-only', 'full-continuation', 'beyond 04:13:00 UTC', 'neither operates the instance nor bypasses it']) assert.ok(combinedCandidate.limitation.includes(value), value);
assert.match(data.journal.find(entry => entry.id === 'inkling-relative-bias-report').next, /archives are now locally verified/);
const depth3 = data.journal.find(entry => entry.id === 'inkling-depth3-failure');
const rowInterventions = data.journal.find(entry => entry.id === 'inkling-row-interventions');
const biasReport = data.journal.find(entry => entry.id === 'inkling-relative-bias-report');
for (const entry of [depth3, rowInterventions, biasReport]) assert.equal(entry.category, 'investigating');
for (const value of ['02:59:59Z', 'zero warmups and zero measured requests', '03:12:30Z', 'active draft depth verified as 3', '113 tokens', '31 requests and 18 warmups', 'jit_clean remains false', '337,876 and 387,575', '42 payload files']) assert.ok(depth3.observation.includes(value), value);
assert.match(depth3.limitation, /does not prove depth 3 never executed/);
for (const value of ['03:43:26Z', '42-token input', 'two output tokens', '43-token target prefix', '24 recorded requests plus four warmups', 'twelve traces of 779', 'layer 1 expert output, entry 32', 'layer 14 attention output, entry 208', 'identical across all 779', '73 / 41 / 41']) assert.ok(rowInterventions.observation.includes(value), value);
for (const value of ['one selected query row', 'not full-continuation equivalence', 'negative intervention', 'Tensor snapshots synchronize', 'not independent experiment reproduction']) assert.ok(rowInterventions.limitation.includes(value), value);
assert.equal(4 * (3 + 3), 24);
assert.equal(4 * 3, 12);
assert.equal(42 + 42 + 73 + 41 + 41, 239);
for (const value of ['reportedly match', 'No completed fixture result', 'not present in the inspected local archive inventory']) assert.ok(biasReport.observation.includes(value), value);
for (const value of ['source-session observation', 'sample counts', 'do not silently reuse', 'does not rule out every cache', 'beyond the saved 03:43:26']) assert.ok(biasReport.limitation.includes(value), value);
assert.match(data.journal.find(entry => entry.id === 'inkling-speculative-gates').next, /pending three-draft wording above is historical/);
const speculativeGates = data.journal.find(entry => entry.id === 'inkling-speculative-gates');
const specPrefix = data.journal.find(entry => entry.id === 'inkling-spec-prefix');
for (const entry of [speculativeGates, specPrefix]) {
  assert.equal(entry.category, 'investigating');
  assert.equal(entry.track, 'inkling');
  assert.ok(!journalView(data.journal, 'measured', true, 'inkling').visibleIds.includes(entry.id));
}
for (const value of ['02:23:47Z', '02:47:41Z', 'closing greedy control never runs', '31 recorded requests plus 18 excluded warmups', '44 output tokens', '32 with CUTLASS', 'matches its own warmup', 'six Triton', 'four of six CUTLASS', 'jit_clean stays false', 'before the final admission flag', '385,921 and 381,832', '42 verified payload']) assert.ok(speculativeGates.observation.includes(value), value);
for (const value of ['No candidate throughput or twofold speedup is admitted', 'own greedy control', 'insufficient in this test', 'no completed candidate outcome or verified active-depth', 'research goal, not a measured result']) assert.ok(speculativeGates.limitation.includes(value), value);
assert.equal(9 + 18 + 3 + 1, 31);
assert.equal(2 * (3 + 6), 18);
for (const value of ['02:35:22Z', '82 / 106 / 137 / 43 / 116 / 131', '162 measured diagnostic requests plus 54 excluded warmups', 'All 162 expected replay prefixes match', 'all eighteen comparisons', 'three comparisons—one of six cases', 'fifteen tokens still match', '46 payload files']) assert.ok(specPrefix.observation.includes(value), value);
for (const value of ['not evidence of mismatched replay history', 'does not prove universal determinism', 'not a proven whole-model explanation', 'not independent experiment reproduction']) assert.ok(specPrefix.limitation.includes(value), value);
assert.equal(6 * 3 * 3 * 3, 162);
assert.equal(6 * 3 * 3, 54);
assert.equal(6 * 3 - 3, 15);
const cleanBaseline = data.journal.find(entry => entry.id === 'inkling-clean-baseline');
assert.equal(cleanBaseline.date, '2026-12-01');
assert.equal(cleanBaseline.category, 'measured');
assert.equal(cleanBaseline.track, 'inkling');
for (const value of ['2026-12-01T01:52:28Z', 'one active B70', 'no speculation, no FP8 KV', 'OMP 4 A → OMP 1 → OMP 4 B', '81 measured requests total', '27 prefill and 54 decode', '27 excluded warmups', '53.459948 / 53.753038 / 53.464251', '0.5442%', '0.00805%', '4.8288 seconds', '2,317.28 / 3,182.75 / 3,042.19', 'all nine measured repeats/configurations', 'recorded measurement log offsets', '640,455-byte', '45 payload files plus its manifest']) assert.ok(cleanBaseline.observation.includes(value), value);
for (const value of ['not a statistical significance test', 'not the average per-prompt speedup', 'not pure kernel throughput', 'quality_verified false', 'performance_only true', 'deployment false', 'not measure the cost of determinism', 'remain unranked', 'not independent experiment reproduction']) assert.ok(cleanBaseline.limitation.includes(value), value);
assert.equal(3 * (3 * 3 + 6 * 3), 81);
assert.equal(3 * (3 + 6), 27);
assert.equal(45 + 1, 46);
const cleanControl = (53.45994819294059 + 53.464250506025984) / 2;
assert.equal(((53.7530384190773 / cleanControl - 1) * 100).toFixed(2), '0.54');
assert.equal(((53.464250506025984 / 53.45994819294059 - 1) * 100).toFixed(3), '0.008');
for (const [tokens, ttft, rate] of [[512, 0.2209491180256009, '2317.28'], [2048, 0.6434682081453502, '3182.75'], [8120, 2.669125927146524, '3042.19']]) assert.equal((tokens / ttft).toFixed(2), rate);
assert.ok(journalView(data.journal, 'measured', true, 'inkling').visibleIds.includes(cleanBaseline.id));
assert.match(data.journal.find(entry => entry.id === 'inkling-deterministic-decode').next, /separate clean greedy OMP screen completed/);
const routerIsolation = data.journal.find(entry => entry.id === 'inkling-router-isolation');
const standalone = data.journal.find(entry => entry.id === 'inkling-standalone-matmul');
const nativeDeterminism = data.journal.find(entry => entry.id === 'inkling-native-determinism');
const deterministicDecode = data.journal.find(entry => entry.id === 'inkling-deterministic-decode');
for (const entry of [routerIsolation, standalone, nativeDeterminism, deterministicDecode]) {
  assert.equal(entry.category, 'investigating');
  assert.equal(entry.track, 'inkling');
}
for (const value of ['22:19:34Z', '22:47:01Z', 'one expert-ID hash and twelve routing-weight hashes', 'CUTLASS disabled', '116 × 2,304', '128 × 2,304', 'FP32 output 116 × 128', '1.430511474609375e-6', 'seven downstream operations', '1,326,120-byte', '50 and 52 payload']) assert.ok(routerIsolation.observation.includes(value), value);
assert.match(routerIsolation.limitation, /repeat-to-first maximum, not CPU-reference error/);
for (const value of ['22:51:37Z', 'PyTorch 2.15.0\u002bxpu', '84 matrix results', '12 / 1 / 1 / 12 / 1 / 12 / 12', '24 distinct results', 'same fixed result', '9.92e-7, not zero', '2.67e-6', '38 payload']) assert.ok(standalone.observation.includes(value), value);
assert.match(standalone.limitation, /Repeatability and closeness to a reference are different/);
assert.equal(7 * 12, 84);
for (const value of ['22:57:10Z', '24 requests and two excluded warmups', '586 recorded boundary entries', 'not more model layers', 'twelve calls per stage', '52 payload']) assert.ok(nativeDeterminism.observation.includes(value), value);
assert.match(nativeDeterminism.limitation, /not proof of equality to every prior nondeterministic output/);
for (const value of ['23:50:45Z', '23:59:52Z', 'before model loading and graph capture', '48 measured and 16 warmups combined', '32/31', '169/116', 'stops at 149', '10,431', '20,862', '24 matched eager/graph', '10,410 measured replay calls', '3,470 warmup calls', '13,880 total', '885,029 and 885,649', '39 payload']) assert.ok(deterministicDecode.observation.includes(value), value);
for (const value of ['single-request workload', 'not universal determinism', 'not a complete-vocabulary', 'Replay calls are not token counts', 'not retrospectively promoted', '616e571']) assert.ok(deterministicDecode.limitation.includes(value), value);
assert.equal(8 * 3 * 2, 48);
assert.equal(8 * 2, 16);
assert.equal(3 * (5 * 256 + 149 + 2 * 1024), 10431);
assert.equal(10431 * 2, 20862);
assert.equal(10410 + 3470, 13880);
assert.match(data.journal.find(entry => entry.id === 'inkling-layer-boundary').next, /competing job finished and fixed-routing work completed/);
const fixedPrefix = data.journal.find(entry => entry.id === 'inkling-fixed-prefix');
assert.equal(fixedPrefix.category, 'investigating');
for (const value of ['21:11:39Z', '169 and 116 tokens', 'zero, one or eight', '144 diagnostic requests plus 18 excluded warmups', '169/1, 168/2 and 161/9', '116/1, 115/2 and 108/9', 'All 144 replay prefixes match', 'within each replay path', 'scores differ between replay paths', 'all eight score vectors differ', 'eager full-prefix prefill', '139,808-byte', '40 listed payload sizes/hashes', '41st safe member']) assert.ok(fixedPrefix.observation.includes(value), value);
for (const value of ['graph capture alone', 'not identify', 'not a complete vocabulary-logit audit', 'not independent experiment reproduction', 'remain unqualified']) assert.ok(fixedPrefix.limitation.includes(value), value);
assert.equal(2 * 3 * 8 * 3, 144);
assert.equal(2 * 3 * 3, 18);
for (const target of [169, 116]) for (const replay of [0, 1, 8]) assert.equal((target - replay) + (replay + 1), target + 1);
const layerBoundary = data.journal.find(entry => entry.id === 'inkling-layer-boundary');
assert.equal(layerBoundary.category, 'investigating');
for (const value of ['21:38:13Z', 'separate eager worker', '24 recorded requests and two excluded warmups', '490 ordered boundary entries', 'all five comparisons', 'layer 0 MoE/MLP output', '116 × 2,304 BF16', 'All 12 preceding', 'zero instrumented requests', 'function serialization was refused', '21:30:15 UTC', 'Insecure serialization remained disabled', '661,856-byte', '85 payload files plus its manifest']) assert.ok(layerBoundary.observation.includes(value), value);
for (const value of ['first changing recorded boundary', 'not a proven first faulty instruction', 'CPU snapshots synchronize', 'not every internal tensor', 'cleanup cause', 'source-reported', 'separate active CPU model job blocked', '177 local passes, two skips', 'four remote host passes', 'not a completed fixed-routing GPU result']) assert.ok(layerBoundary.limitation.includes(value), value);
assert.equal(2 * (6 + 6), 24);
assert.equal(6 - 1, 5);
assert.equal(85 + 1, 86);
assert.match(data.journal.find(entry => entry.id === 'inkling-corrected-drift').next, /fixed-prefix test completed/);
const correctedDrift = data.journal.find(entry => entry.id === 'inkling-corrected-drift');
assert.equal(correctedDrift.category, 'investigating');
assert.equal(correctedDrift.track, 'inkling');
for (const value of ['20:39:50Z', 'one active B70', 'fork d16280ff', 'without speculative decoding', 'fixed seed 0', '32 and 31 tokens', '60 diagnostic responses plus 12 excluded warmups', '256-output cap', 'stops at 149', 'graph A 3/2, eager 1/1, graph B 2/1', '2/4, 2/5 and 2/4', 'not every input/policy group varies', '137 or 85', 'swap order before any end-of-message marker', '1,216,573-byte', '38 listed payload sizes', '39th safe member']) assert.ok(correctedDrift.observation.includes(value), value);
for (const value of ['responsible operation remains unidentified', 'identical internal state', 'universal eager determinism', 'not the same as every request ending naturally', 'does not score semantic quality', 'not independent experiment reproduction', 'earlier access blocker is superseded', 'no completed result', '616e571']) assert.ok(correctedDrift.limitation.includes(value), value);
assert.equal(3 * 2 * 2 * 5, 60);
assert.equal(3 * 2 * 2, 12);
assert.equal(38 + 1, 39);
assert.match(data.journal.find(entry => entry.id === 'inkling-measurement-audit').next, /access recovered.*60-response diagnostic completed/);
const newCore = data.journal.find(entry => entry.id === 'inkling-new-core-drift');
assert.equal(newCore.category, 'investigating');
for (const value of ['19:26:07Z', 'one active B70', 'd16280ff18c243b73323a361cefab6a5f7164e74', '48 recorded measured responses', 'three excluded', '31–64 inputs', 'two of 16', '137 and 85', '253.0092', '6.8869/6.9505', '321,918-byte', '25 unique safe', 'two follow-up passes', 'missing compiled-extension']) assert.ok(newCore.observation.includes(value), value);
for (const value of ['observed, not admitted', 'must not be ranked against 241.22', 'not upstream main', 'not a measured barrier-to-last-response interval', 'not an all-member checksum audit']) assert.ok(newCore.limitation.includes(value), value);
assert.equal((16 * (256 - 1) / 16.125898043159395).toFixed(2), '253.01');
const measurementAudit = data.journal.find(entry => entry.id === 'inkling-measurement-audit');
assert.equal(measurementAudit.category, 'investigating');
for (const value of ['index 13', 'fingerprints differ', 'third variant is withdrawn', 'Index 8', 'two distinct outputs among five repeats', 'JIT warnings after the single warmup', 'double-counted activity', 'one before/after counter pair', 'all output tokens', '168 local tests passed, two skipped', 'did not execute those research tests']) assert.ok(measurementAudit.observation.includes(value), value);
for (const value of ['not a remotely validated fix', 'Do not retroactively recompute old rates', 'end-of-message markers', 'authentication expired', 'No completed sustained workload']) assert.ok(measurementAudit.limitation.includes(value), value);
assert.match(measurementAudit.next, /86,400.*not an actual 24-hour run/);
for (const id of ['inkling-fp8-confirmed', 'inkling-kernel-ladder', 'inkling-concurrency']) {
  const entry = data.journal.find(item => item.id === id);
  assert.equal(entry.category, 'investigating');
  assert.match(entry.limitation, /Later measurement audit/);
  assert.ok(!journalView(data.journal, 'measured', true, 'inkling').visibleIds.includes(id));
}
assert.match(data.journal.find(entry => entry.id === 'inkling-drift').observation, /claimed cross-launch third variant is withdrawn/);
assert.match(data.journal.find(entry => entry.id === 'inkling-core-transition').next, /two follow-up checks are reported passed/);
const scheduled = data.journal.find(entry => entry.id === 'inkling-scheduled-blocked');
assert.equal(scheduled.category, 'investigating');
assert.equal(scheduled.track, 'inkling');
for (const value of ['18:21:04Z', 'blocked with Solo control tokens drifted', 'one B70', 'seven speculative tokens at batch sizes 1–2', 'three at 3–32', '48 recorded measured responses', 'three excluded', '31–64 tokens', 'Two of 16', '137 and 85', '241.2232', '4.4906', 'observed, not admitted', '321,807-byte', '25 unique safe']) assert.ok(scheduled.observation.includes(value), value);
for (const value of ['do not rank', 'one burst', 'not a paired scaling experiment', 'not client first-visible-token', 'not a full raw audit', 'not published in 616e571', 'does not advance the Qwen cutoff']) assert.ok(scheduled.limitation.includes(value), value);
assert.equal(16 * 3, 48);
assert.equal(16 * (256 - 1), 4080);
assert.equal((4080 / 16.913795061875135).toFixed(2), '241.22');
const coreTransition = data.journal.find(entry => entry.id === 'inkling-core-transition');
assert.equal(coreTransition.category, 'investigating');
for (const value of ['main revision f8cb60fa lacks', 'separate vLLM fork revision d16280ff', '66 passes', 'no completed result reviewed']) assert.ok(coreTransition.observation.includes(value), value);
assert.match(coreTransition.limitation, /not an upstream-main benchmark/);
assert.match(coreTransition.limitation, /must not be relabeled/);
const fp8 = data.journal.find(entry => entry.id === 'inkling-fp8-confirmed');
assert.equal(fp8.category, 'investigating');
assert.equal(fp8.track, 'inkling');
for (const value of ['17:53:23Z', 'one B70', '18 measured responses and three warmups', '107.6938 / 119.5720 / 107.6769', '+11.04%', '9.62% lower', '15.21% higher', '-7.09% to +17.72%', 'two of six regressing', 'none of the six', '165,479-byte', '25 structurally checked']) assert.ok(fp8.observation.includes(value), value);
for (const value of ['ratio of medians', 'not the mean', 'no semantic-equivalence', 'not a full raw audit', 'earlier hybrid/sparse-history startup failure', 'no new result reviewed']) assert.ok(fp8.limitation.includes(value), value);
const fp8Control = (107.69375516525555 + 107.67693406024995) / 2;
assert.equal(((119.57200603015477 / fp8Control - 1) * 100).toFixed(2), '11.04');
assert.equal(((1 - 2.369623885024339 / ((2.623695675516501 + 2.6202504839748144) / 2)) * 100).toFixed(2), '9.62');
assert.equal(((0.08958323393017054 / ((0.07660981453955173 + 0.07889694045297801) / 2) - 1) * 100).toFixed(2), '15.21');
assert.match(data.journal.find(entry => entry.id === 'inkling-fp8-pending').status, /Historical/);
assert.match(data.journal.find(entry => entry.id === 'inkling-fp8-pending').next, /inkling-fp8-confirmed/);
assert.equal(data.journal.filter(entry => entry.track === 'inkling').length, 33);
assert.equal(data.journal.filter(entry => ['qwen', 'shared'].includes(entry.track)).length, 73);
for (const track of ['all', 'qwen', 'inkling', 'ctrl', 'shared']) for (const category of ['all', 'measured', 'investigating', 'next']) {
  const matching = data.journal.filter(entry => (track === 'all' || entry.track === track) && (category === 'all' || entry.category === category));
  assert.deepEqual(journalView(data.journal, category, false, track), { visibleIds: matching.slice(0, 6).map(entry => entry.id), total: matching.length });
  assert.deepEqual(journalView(data.journal, category, true, track).visibleIds, matching.map(entry => entry.id));
}
assert.deepEqual(journalView(data.journal, 'next', false, 'inkling'), { visibleIds: [], total: 0 });
assert.throws(() => journalView(data.journal, 'all', false, 'unknown'));
const inklingLadder = data.journal.find(entry => entry.id === 'inkling-kernel-ladder');
for (const value of ['80.6882', '107.6212', 'one of six', '17:19:53', 'Eighteen measured responses', '30 measured responses']) assert.ok(inklingLadder.observation.includes(value), value);
assert.match(inklingLadder.limitation, /relative to the existing DSpark path/);
assert.equal(((80.68821385080379 / ((75.88599334479788 + 76.0150637793015) / 2) - 1) * 100).toFixed(2), '6.24');
assert.equal(((107.62124974035669 / ((76.06870618461991 + 76.06133107906523) / 2) - 1) * 100).toFixed(2), '41.49');
const inklingPrefill = data.journal.find(entry => entry.id === 'inkling-prefill');
assert.match(inklingPrefill.observation, /27 measured requests and nine warmups/);
assert.match(inklingPrefill.limitation, /including first-token generation and engine overhead/);
assert.equal((2048 / 0.620117197977379).toFixed(2), '3302.60');
assert.equal((8120 / 2.5398758130613714).toFixed(2), '3197.01');
const inklingDrift = data.journal.find(entry => entry.id === 'inkling-drift');
for (const value of ['blocked, not admitted', '265.85', '224.62', '137 and 149', '20 diagnostic responses']) assert.ok(inklingDrift.observation.includes(value), value);
assert.match(inklingDrift.limitation, /do not establish a drift probability/);
const inklingConcurrency = data.journal.find(entry => entry.id === 'inkling-concurrency');
assert.match(inklingConcurrency.limitation, /not like-for-like scaling factors/);
assert.match(inklingConcurrency.observation, /13 of 14 speculative/);
assert.match(data.journal.find(entry => entry.id === 'inkling-fp8-pending').limitation, /partial number/);
const deadlineNote = data.journal.find(entry => entry.id === 'harness-deadline-local-fix');
assert.equal(deadlineNote.category, 'investigating');
assert.equal(deadlineNote.source, 'harness-deadline-correction');
assert.equal(deadlineNote.date, '2026-11-29');
for (const value of ['before any candidate container', 'six research entrypoints', 'duration with an absolute monotonic deadline', 'adds the monotonic start', 'reserve is retained', 'Local regression assertions', 'reported passing', 'different evidence-count check']) assert.ok(deadlineNote.observation.includes(value), value);
for (const value of ['Unpublished local code plus session reports', 'not a new numeric result export', 'did not run research tests', 'do not establish full-run success', 'No reviewed evidence changes', 'separate from the profiler BOOTTIME/RAW', '02:03:58 UTC', '616e571']) assert.ok(deadlineNote.limitation.includes(value), value);
// Illustrative clock arithmetic only, not a new research measurement.
const monotonicStart = 2_000_000, secondsRemaining = 1_000_000, stageBudget = 7200, reserve = 600;
assert.ok(Math.min(monotonicStart + stageBudget, secondsRemaining - reserve) < monotonicStart);
assert.equal(Math.min(monotonicStart + stageBudget, monotonicStart + secondsRemaining - reserve) - monotonicStart, stageBudget);
const recoveryReport = data.journal.find(entry => entry.id === 'baseline-recovery-nov25-report');
assert.equal(recoveryReport.category, 'investigating');
assert.equal(recoveryReport.source, 'baseline-recovery-session');
for (const value of ['failed its health check', 'missing libsvml.so', 'without the original oneAPI environment', 'already gone', 'known-good environment', 'one smoke request', '28 input tokens and 3 output tokens', 'incident closed', 'No explicit recovery completion timestamp']) assert.ok(recoveryReport.observation.includes(value), value);
for (const value of ['Session-only recovery report', 'not independently verified live health', 'does not qualify', 'No model, driver or system-library fix', 'not Qwen benchmark results', 'do not supply a completed four-user result', '02:03:58 UTC', '616e571']) assert.ok(recoveryReport.limitation.includes(value), value);
const twoUser = data.journal.find(entry => entry.id === 'two-user-exactness-session');
assert.equal(twoUser.category, 'investigating');
assert.equal(twoUser.source, 'two-user-exactness-report');
for (const value of ['six measured two-user', 'token-identical', '20.8 tokens/s', '58.2 seconds', '3.14-second', 'no drafts', 'no prompt-cache borrowing', '256-token', '3,072 expert slots', 'three bursts of two users', '512 output tokens', 'nominal 2,048-token target', 'actual input counts are not exported', 'no completed four-user result']) assert.ok(twoUser.observation.includes(value), value);
for (const value of ['not an audited numeric export', 'does not repair the existing FIFO', 'do not reuse earlier 1,970', 'median of per-burst p95 values', 'not a robust tail estimate', 'Exact aggregation', 'not identified', 'No newer explicit observation timestamp']) assert.ok(twoUser.limitation.includes(value), value);
assert.equal(3 * 2, 6);
assert.equal(Math.ceil(2 * 0.95), 2);
const fairness = chapters.find(chapter => chapter.id === 'fairness');
assert.equal(fairness.source, 'two-user-exactness-report');
assert.equal(fairness.journal, 'two-user-exactness-session');
assert.match(fairness.discovery, /session-only/);
assert.match(fairness.discovery, /not robust tail evidence/);
const draftAudit = data.journal.find(entry => entry.id === 'xestrata-draft-published');
assert.equal(draftAudit.category, 'measured');
assert.equal(draftAudit.source, 'xestrata-draft-audit');
for (const value of ['616e571', '439 / 1,970 / 8,120', '512 outputs', 'Nine measured requests plus three excluded warmups', '18 measured and six warmups', '12.0677–12.0720', '13.2119–13.2647', '17.2977–17.4126', '18.57–18.60%', '20.72–21.03%', '26.47–26.96%', '2.2901–2.3023', '37.70–39.91%', '15.18–16.50%', '6,067', '307 archive members', '1,144,884 bytes', '02:03:58 UTC']) assert.ok(draftAudit.observation.includes(value), value);
for (const [candidate, control, lessTime, moreRate] of [[12.067699674982578, 14.825838933000341, '18.60', '22.86'], [12.071994482073933, 14.825838933000341, '18.57', '22.81'], [13.211902022128925, 16.73131202813238, '21.03', '26.64'], [13.26473566191271, 16.73131202813238, '20.72', '26.13'], [17.297703607939184, 23.681429548189044, '26.96', '36.91'], [17.412613057065755, 23.681429548189044, '26.47', '36.00']]) {
  assert.equal(((1 - candidate / control) * 100).toFixed(2), lessTime);
  assert.equal(((control / candidate - 1) * 100).toFixed(2), moreRate);
}
const draftControl = data.journal.find(entry => entry.id === 'draft-control-published');
assert.equal(draftControl.category, 'measured');
for (const value of ['14.7369 / 16.9252 / 25.3999', '21.5567 / 24.2839 / 38.0785', '31.64% / 30.30% / 33.30%', '46.28% / 43.48% / 49.92%', '47.86% / 50.37% / 43.04%', '107 / 201 / 191', '26 / 27 / 42', 'only the short prompt', '307-member', 'wrong archive']) assert.ok(draftControl.observation.includes(value), value);
assert.match(draftControl.limitation, /Both llama arms have changed_dense_representation false/);
for (const [noDraft, draft, rateLoss, timeIncrease] of [[14.73691617604345, 21.55673704110086, '31.64', '46.28'], [16.925167532870546, 24.28388007497415, '30.30', '43.48'], [25.399879765929654, 38.078539978014305, '33.30', '49.92']]) {
  assert.equal(((1 - noDraft / draft) * 100).toFixed(2), rateLoss);
  assert.equal(((draft / noDraft - 1) * 100).toFixed(2), timeIncrease);
}
const concurrencyStop = data.journal.find(entry => entry.id === 'concurrency-protocol-stop');
assert.equal(concurrencyStop.category, 'investigating');
for (const value of ['zero recorded cases', 'nonterminal RESUME', 'without a new explicit time', 'serialized admission wait', 'no completed two- or four-user result']) assert.ok(concurrencyStop.observation.includes(value), value);
assert.match(concurrencyStop.limitation, /does not prove zero engine activity/);
assert.match(concurrencyStop.limitation, /not a reviewed result export/);
const draftRepeat = data.journal.find(entry => entry.id === 'draft-control-repeat-report');
assert.match(draftRepeat.status, /Historical session report/);
assert.match(draftRepeat.next, /xestrata-draft-published/);
assert.equal(draftRepeat.category, 'investigating');
assert.equal(draftRepeat.source, 'xestrata-draft-report');
for (const value of ['b1024/ub512', '42–50%', '20–25 tokens/s versus 35–37', '21.5–38.3 seconds', '14.8 / 16.9 / 25.4', 'no component-level timing breakdown', '51.1 / 53.7 / 51.1', '12.1 / 13.3 / 17.4', 'within about 1%', '439 / 1,970 / 8,120', '512 outputs', 'nine measured requests plus three excluded warmups', '18 measured requests and six warmups', 'not audited raw coverage or pooled medians', 'without a new explicit outcome timestamp', 'after the first archive was sealed', 'rebuilding before transfer']) assert.ok(draftRepeat.observation.includes(value), value);
for (const value of ['session-only completion reports', 'not a reviewed numeric export', 'do not identify each shape median', 'Decode timer scopes remain unreconciled', 'Acceptance is not speed', 'not an independent-review endorsement', 'gate permits FIFO failure', 'rebuilding is not verified custody', 'No exact final archive size', 'No new explicit completion timestamp']) assert.ok(draftRepeat.limitation.includes(value), value);
assert.equal(2 * 9, 18);
assert.equal(2 * 3, 6);
const draftStop = data.journal.find(entry => entry.id === 'llama-draft-memory-stop');
assert.match(draftStop.status, /Historical session report/);
assert.match(draftStop.next, /draft-control-repeat-report/);
assert.equal(draftStop.category, 'investigating');
assert.equal(draftStop.source, 'xestrata-draft-report');
for (const value of ['31,909 MiB', '32,656 MiB', '747 MiB', 'unchanged 1,024 MiB reserve', 'before any request', 'no inference speed sample', 'without an explicit outcome timestamp', 'b1024/ub512', '14.8 / 16.9 / 25.4', '30,145 MiB', '24,049 MiB', '439 / 1,970 / 8,120', '512 outputs', 'nine measured requests', 'not audited raw coverage', 'reported starting only']) assert.ok(draftStop.observation.includes(value), value);
for (const value of ['not a sanitized numeric result or verified raw archive', 'publication remains b3d4c67', 'not zero tokens/s', 'Both layer placement and microbatch change', 'gate explicitly permits the known FIFO failure', 'No draft benefit', 'No newer explicit outcome timestamp']) assert.ok(draftStop.limitation.includes(value), value);
assert.equal(32656 - 31909, 747);
assert.ok(747 < 1024);
assert.ok(32656 - 30145 > 1024);
const vllm = data.journal.find(entry => entry.id === 'vllm-published-feasibility');
assert.equal(vllm.category, 'investigating');
assert.equal(vllm.source, 'vllm-feasibility');
for (const value of ['23:11:02 UTC', '0.26.0+XPU', 'still rejects XPU', '0.34.0', 'at least 0.30.0', 'not this model', '181,219,801,476 bytes', 'PLE in BF16', '250 GB', '130 GB', '266 GB', 'b3d4c67']) assert.ok(vllm.observation.includes(value), value);
for (const value of ['not a hardware benchmark', 'not measured runtime peaks', 'MXFP4 size is unverified', 'No GPU work', 'zero inference performance samples', 'not an engine-only comparison']) assert.ok(vllm.limitation.includes(value), value);
const draftReport = data.journal.find(entry => entry.id === 'xestrata-draft-session-screen');
assert.equal(draftReport.category, 'investigating');
assert.equal(draftReport.source, 'xestrata-draft-report');
assert.match(draftReport.status, /Historical session report/);
for (const value of ['Preparation is not a performance result', '191 of 256', 'stopped before any request', '6,067', 'three remained 6,144', 'nine measured and three excluded warmups', '512 outputs', 'medians of three', '439 / 1,970 / 8,120', '12.07 / 13.21 / 17.31', '2.06 / 3.70 / 7.30', '51.0 / 53.7 / 51.0', '58–64%', 'FIFO still fails', 'without a new explicit outcome time', 'no completion is reviewed']) assert.ok(draftReport.observation.includes(value), value);
for (const value of ['source-session reports, not a reviewed numeric export', 'not been independently recomputed', 'timer scope remains unreconciled', 'not a full-screen token audit', 'neither a semantic defect nor harmless equivalence', 'not a free exact-output speedup', 'not a matched draft-enabled comparison', 'tier capacity differs', 'No fresh custody claim or deployment', 'does not advance reviewedThrough']) assert.ok(draftReport.limitation.includes(value), value);
assert.equal(3 * 3, 9);
assert.equal(3 * (3 + 1), 12);
assert.equal(6144 - 6067, 77);
const resident = data.journal.find(entry => entry.id === 'xestrata-resident-results');
assert.equal(resident.category, 'measured');
assert.equal(resident.source, 'xestrata-resident-comparison');
for (const value of ['One user, 16K capacity', '439 / 1,970 / 8,120', '512 outputs', 'nine measured requests plus three excluded warmups', 'medians of three repetitions per shape', '6,144 expert slots per GPU', 'assigned twelve layers', '8,192-token chunks', 'C1-A1-C2-A2', 'controls run once each', '17.27–17.29%', '12.05–12.06%', '13.70–13.71%', '4.57–4.59%', '3.09–3.11%', '258 archive members', '152 for wider controls', '22:59:44 UTC']) assert.ok(resident.observation.includes(value), value);
for (const value of ['ub512/ub1024 each have one run', '61.4%', 'only against ub128', 'prose states', '11%', 'Client first-output/wall timing', 'native polling versus HTTP', 'Changed dense values', 'Both engines still fail FIFO', 'not general quality equivalence', 'no measured two-user behavior', 'No landmark or deployment']) assert.ok(resident.limitation.includes(value), value);
// Per-run medians, not pooled observations; time reduction and rate gain use different denominators.
for (const [ttft, wall, ttftReduction, wallReduction, rateGain] of [
  [7.233745817095041, 20.825332382228225, '17.29', '12.06', '13.71'],
  [7.235502548050135, 20.828582704998553, '17.27', '12.05', '13.70']
]) {
  assert.equal(((1 - ttft / 8.74631113698706) * 100).toFixed(2), ttftReduction);
  assert.equal(((1 - wall / 23.681429548189044) * 100).toFixed(2), wallReduction);
  assert.equal(((23.681429548189044 / wall - 1) * 100).toFixed(2), rateGain);
  assert.ok(resident.observation.includes(`${wall.toFixed(4)}`));
}
for (const [candidate, control, increase] of [[15.502688508015126, 14.825838933000341, '4.57'], [15.505672104889527, 14.825838933000341, '4.59'], [17.25243174796924, 16.73131202813238, '3.11'], [17.2489691558294, 16.73131202813238, '3.09']]) assert.equal(((candidate / control - 1) * 100).toFixed(2), increase);
const firstScreen = data.journal.find(entry => entry.id === 'xestrata-first-screen-published');
assert.equal(firstScreen.source, 'xestrata-published-screen');
for (const value of ['5.745 / 23.319 / 94.824', '18.874 / 36.580 / 108.109', '15.305 / 19.152 / 35.828', '18.9% / 47.6% / 66.9% lower', '1.233 / 1.910 / 3.017 times', '175 members', '416,011-byte', '20:34:25 / 20:42:05']) assert.ok(firstScreen.observation.includes(value), value);
const screenLimits = data.journal.find(entry => entry.id === 'xestrata-screen-limitations');
assert.equal(screenLimits.source, 'xestrata-screen-limits');
for (const value of ['21:09:14 UTC', 'four configurations', 'eight outputs', '256-output', 'native 0/12 and generic 12/12', '1/2/16/256', 'bookkeeping stop', '5,856', '6,144', 'stopped before requests', 'zero speed samples', 'five of six', 'fail FIFO', 'both resident runs', '22 / 27 / 42', '28,509 of 32,656 MiB', '1,273,058', '274,041']) assert.ok(screenLimits.observation.includes(value), value);
for (const value of ['not establish long-form semantic equivalence', 'not measured peaks', 'not a full copy', 'single-pass timing', 'native router defect is not repaired', 'lack counterbalanced repeats', 'not independent website raw reanalysis']) assert.ok(screenLimits.limitation.includes(value), value);
assert.deepEqual(['measured', 'investigating', 'next'].map(category => data.journal.filter(entry => entry.category === category).length), [50, 72, 1]);
const reportedScreen = data.journal.find(entry => entry.id === 'xestrata-single-user-report');
assert.match(reportedScreen.status, /Historical session summary/);
assert.match(reportedScreen.next, /xestrata-resident-results/);
assert.equal(reportedScreen.category, 'investigating');
assert.equal(reportedScreen.source, 'xestrata-clean-screen-report');
for (const value of ['source session reports', 'nine measured requests from three warmups', 'three measured repetitions', 'medians', '439, 1,970 and 8,120', '512 outputs', '5.7 / 23.3 / 94.8', '38.5–38.9', '5/6', 'FIFO remains incorrect', '1.5 seconds', '19.2 at 8,120', 'balanced FA-on', '433', '34.8', '175-file']) assert.ok(reportedScreen.observation.includes(value), value);
assert.equal(3 * 3, 9);
assert.equal(9 + 3, 12);
for (const value of ['source-session reports, not a numeric export', 'does not establish balanced-control', 'timers differ in scope', 'wall-time versus wall-throughput denominator', 'not robust tails', '20:02:20 UTC', 'FIFO failure persists', 'No landmark']) assert.ok(reportedScreen.limitation.includes(value), value);
const reportedPrefill = data.journal.find(entry => entry.id === 'xestrata-prefill-operator-report');
assert.equal(reportedPrefill.category, 'investigating');
for (const value of ['native prefill router 0/12', 'generic router 12/12', 'four token counts', 'three finite fixtures', 'missing loaded-SYCL evidence', '20:02:20 UTC', '117 local tests']) assert.ok(reportedPrefill.observation.includes(value), value);
assert.equal(4 * 3, 12);
assert.match(reportedPrefill.limitation, /no new reviewed result JSON or verified raw archive/);
assert.match(reportedPrefill.limitation, /bookkeeping failure is not erased/);
const verifiedProbe = data.journal.find(entry => entry.id === 'xestrata-probe-verified');
assert.equal(verifiedProbe.category, 'measured');
assert.equal(verifiedProbe.source, 'xestrata-probe-audit');
for (const value of ['28 input tokens', '3 generated tokens', 'zero offered drafts', '816 host routing rows', 'four GPUs and 48 layers', '1,440 device-side', '444,775-byte', '115 member hashes', 'not another successful request', '17:25:57 UTC', '17:26:48 UTC']) assert.ok(verifiedProbe.observation.includes(value), value);
for (const value of ['not clean throughput', 'not the later logging-free quality failure', 'local-only', 'not rerun the raw audit', 'No deployed workaround']) assert.ok(verifiedProbe.limitation.includes(value), value);
const prefillStop = data.journal.find(entry => entry.id === 'xestrata-clean-prefill-failure');
assert.equal(prefillStop.category, 'investigating');
assert.equal(prefillStop.source, 'xestrata-prefill-stop');
for (const value of ['19:41:42 UTC', 'Arithmetic, sum and JSON-schema', 'engine error', '19:46:41 UTC', 'four token counts', '256-token chunk', 'three fixtures', '19:57:16 UTC', 'no completed test outcome', '116 local checks']) assert.ok(prefillStop.observation.includes(value), value);
for (const value of ['source-session reports, not a reviewed numeric export', 'not a normally completed wrong FIFO answer', 'do not prove', 'not a successful GPU result', '115-file probe archive does not cover', 'not ongoing health']) assert.ok(prefillStop.limitation.includes(value), value);
const genericProbe = data.journal.find(entry => entry.id === 'xestrata-generic-probe-report');
assert.equal(genericProbe.category, 'investigating');
assert.equal(genericProbe.source, 'xestrata-generic-probe');
for (const value of ['source session and local continuity note', '28 input tokens and 3 generated tokens', 'All 816', 'finite weights', 'no correctness guard is removed', '17:26:48 UTC', 'Access expired before exporting', 'prepared but never executed', '115 local tests']) assert.ok(genericProbe.observation.includes(value), value);
for (const value of ['not an audited numeric export', 'not off-instance hash-verified', 'prior verified archives do not include this probe', 'One instrumented three-token response cannot rank speed', 'long-prompt prefill path has not yet completed', 'not a bit-identical engine-only swap', 'not current live health', 'No clean speed result']) assert.ok(genericProbe.limitation.includes(value), value);
assert.match(genericProbe.status, /Historical unverified report/);
assert.match(genericProbe.next, /xestrata-probe-verified/);
const routerMatrix = data.journal.find(entry => entry.id === 'xestrata-router-matrix');
assert.equal(routerMatrix.category, 'measured');
assert.equal(routerMatrix.source, 'xestrata-router-operator');
for (const value of ['16:37:13 UTC', '16:37:14 UTC', 'two 72-case matrices', 'one/two tokens', '512 experts', 'top-10 routing', 'three finite patterns', 'two repetitions', 'generic plus separate publication passes 24/24', 'native separate passes 0/24', 'native fused passes 0/24', 'remain in range', '44/48 original and 41/48 inline', 'weights should be 0.1', 'changes some erroneous values', '293 member hashes', '550,192-byte', '113 local tests', '11 Linux harness checks']) assert.ok(routerMatrix.observation.includes(value), value);
assert.equal(2 * 3 * 2 * 3 * 2, 72);
assert.equal(2 * 2 * 3 * 2, 24);
assert.equal(72 - 24, 48);
for (const value of ['selected-GPU synthetic tests', 'not a full-model run', 'not a specific compiler defect', 'do not reproduce the exact full-model out-of-range signature', 'failed intervention, not a workaround', 'not yet a validated full-model fallback', 'separate from the older 293-member', 'Dated health is not live monitoring', 'No guard removed']) assert.ok(routerMatrix.limitation.includes(value), value);
assert.match(routerMatrix.next, /implementation\/arithmetic changes must be disclosed/);
const xeFailure = data.journal.find(entry => entry.id === 'xestrata-first-request-failure');
assert.equal(xeFailure.category, 'measured');
assert.equal(xeFailure.source, 'xestrata-load-failure');
for (const value of ['one user, 16K', 'changed dense representation', '15,130 / 14,847 / 14,847 / 15,491 MiB', 'zero generated tokens and zero completed requests', 'speed_samples is 0 and metrics is null', 'No warmup or measured response completed', '20:01:37', '20:03:36', '20:03:37', '293 member hashes', '737,749-byte']) assert.ok(xeFailure.observation.includes(value), value);
assert.match(xeFailure.limitation, /Speed is unavailable, not zero tokens\/s/);
assert.match(xeFailure.limitation, /not inference throughput or request-peak capacity/);
const xeRouting = data.journal.find(entry => entry.id === 'xestrata-first-routing-diagnosis');
assert.equal(xeRouting.category, 'investigating');
assert.equal(xeRouting.source, 'xestrata-routing-diagnosis');
for (const value of ['20:33:33 UTC', 'GPU 0, layer 0, prompt position 0', 'two-token window', 'top-10 routing over 512 experts', 'Eight of the first 20 IDs', 'All 48 host routing observations', '96 device-side records', '95 contain invalid IDs', 'guard remained active', '20:32:27', '319 member hashes', '898,230-byte']) assert.ok(xeRouting.observation.includes(value), value);
for (const value of ['after the router/publication branch', 'read after window completion', 'not proof of a compiler or kernel defect', 'downstream, not independent causal evidence', 'first exit cause remains unproved', 'second was watchdog termination', 'no threshold or routing guard was relaxed', 'not a full-model kernel-time trace or a speed result']) assert.ok(xeRouting.limitation.includes(value), value);
assert.match(xeRouting.next, /not a completed fix/);
const xeBuilt = data.journal.find(entry => entry.id === 'xestrata-built-checkpoint');
assert.equal(xeBuilt.category, 'measured');
assert.equal(xeBuilt.source, 'xestrata-checkpoint');
for (const value of ['19:31:49 UTC', '19:33:14 UTC', '158 compilation', '1,495,822,707', '460 conversions', '196 tensors change', '618,859,228 of 642,252,800', '101 of 40,960', '264 F32', '75,816,960', '618,859,329', '0.014404296875', '985,825,280/1,436,221,440', '1,638,400 gate', '1,638,400 down', '106 local', '411 member hashes', '1,073,773-byte']) assert.ok(xeBuilt.observation.includes(value), value);
assert.equal(195 + 1, 196);
assert.equal(460 - 196, 264);
assert.equal(618859228 + 101, 618859329);
for (const value of ['unpublished local checkpoint', 'not a full-model load', 'changed dense representation', 'not the large pack/toolchain/source trees in full', 'not ongoing health']) assert.ok(xeBuilt.limitation.includes(value), value);
const xeMarkers = data.journal.find(entry => entry.id === 'xestrata-marker-calibration');
assert.equal(xeMarkers.category, 'measured');
for (const value of ['two four-device captures', '16 expected active marker kernels', 'no paused-phase kernels', 'without extra tolerance', 'zero profiler issues', 'both Level Zero adapter libraries', 'CPU-only reproducer', 'All three probe segments restored']) assert.ok(xeMarkers.observation.includes(value), value);
for (const value of ['no V2-only tracing claim', 'tiny markers only', 'not full-model graph-node coverage', 'precise cross-device overlap', 'Earlier failed attempts remain failed']) assert.ok(xeMarkers.limitation.includes(value), value);
const xeFull = data.journal.find(entry => entry.id === 'xestrata-full-model-gates');
assert.equal(xeFull.category, 'investigating');
assert.equal(xeFull.source, 'xestrata-full-model-preflight');
for (const value of ['512, 2K and 8K', 'three measured repetitions', '28.44 GiB', '1 GiB reserve', 'before baseline changes', 'before loading weights']) assert.ok(xeFull.observation.includes(value), value);
for (const value of ['untimed session reports', 'Planned request counts are not completed samples', 'No completed full-model load', 'not measured peak capacity', 'earlier preparation checkpoint, not these later attempts']) assert.ok(xeFull.limitation.includes(value), value);
const xePreparation = data.journal.find(entry => entry.id === 'xestrata-preparation-gates');
assert.equal(xePreparation.category, 'investigating');
assert.equal(xePreparation.source, 'xestrata-preparation');
for (const value of ['source session reports', 'rejects the installed icpx', 'DPC++ 7.2.0', 'not shown installed or validated', 'Expert skipping', 'planned controls, not verified effective settings', 'nearest-even BF16/F16', 'tests cannot run because NumPy is absent', 'earlier llama.cpp calibration cannot certify it']) assert.ok(xePreparation.observation.includes(value), value);
for (const value of ['source-session preparation evidence', 'No new measurement timestamp', 'not a test pass', 'availability is not build success', 'No completed candidate installation, pack/load, benchmark, device trace or new backup']) assert.ok(xePreparation.limitation.includes(value), value);
const engineGate = data.journal.find(entry => entry.id === 'engine-admission-gates');
assert.equal(engineGate.category, 'investigating');
assert.equal(engineGate.source, 'engine-admission');
for (const value of ['17:52:10 UTC', 'six existing Q6 shards', '1,224 tensors', '549 Q8_0', '557 F32', '94 Q6_K', '24 BF16', '460 dense-tensor conversions', '195 Q8_0 → BF16', '264 F32 → BF16', '1 F32 → F16', '985,825,280', '114,754,096,640', '109,248,512,000', '54,400,261,120', '54,400,261,312', 'Three inspection evidence files', 'dispatch explicitly rejects XPU']) assert.ok(engineGate.observation.includes(value), value);
assert.equal(195 + 264 + 1, 460);
assert.equal(549 + 557 + 94 + 24, 1224);
assert.equal(54400261312 - 54400261120, 192);
for (const value of ['not whether values are preserved', 'not a full weight hash', 'changed representation, not engine-only', 'No alternative engine was installed or benchmarked', 'Findings are local-only']) assert.ok(engineGate.limitation.includes(value), value);
const correctedAudit = data.journal.find(entry => entry.id === 'fa-audit-correction');
assert.equal(correctedAudit.category, 'measured');
assert.equal(correctedAudit.source, 'corrected-fa-audit');
for (const value of ['34,012 bytes', '66 saved responses', '42 scalar/scored', '24 long-form structural', '204 startup regression', '12 quality/measured launches', '144 performance/warmup', 'warmup-excluding timestamp bounds', 'unchanged from v2', '101 local checks', 'nine new negative-audit tests']) assert.ok(correctedAudit.observation.includes(value), value);
assert.equal(42 + 24, 66);
assert.equal(12 * 17, 204);
for (const value of ['Earlier wording overstated v2', 'structural-only, not semantic quality proof', 'Per-child loaded libraries were not captured', 'not independent hashing', 'date-only reanalysis', 'not yet published', 'No quality waiver']) assert.ok(correctedAudit.limitation.includes(value), value);
const recoveredBaseline = data.journal.find(entry => entry.id === 'baseline-recovered');
assert.equal(recoveredBaseline.source, 'baseline-recovery');
for (const value of ['17:14:02 UTC', 'one-user, 8,192-context', 'v21 remained completed and untouched', 'shutdown initiator is unknown']) assert.ok(recoveredBaseline.observation.includes(value), value);
assert.match(recoveredBaseline.limitation, /Raw recovery logs are not verified off-instance/);
assert.match(recoveredBaseline.limitation, /not a benchmark, deployment or continuing live-health guarantee/);
const pathReview = data.journal.find(entry => entry.id === 'attention-path-scope');
assert.equal(pathReview.category, 'investigating');
assert.equal(pathReview.source, 'attention-path-review');
for (const value of ['four requests', 'two per FA-off/on arm', '1,938 input tokens and 256 outputs', 'No new measured requests', 'QSA indexer top-k/scatter', 'selected GPU kernel family was not observed', 'specified, not activated', 'fresh remote-state checks and the trace have not been performed']) assert.ok(pathReview.observation.includes(value), value);
for (const value of ['uncommitted local interpretation', 'not a newly published experiment', 'actual device-copy disappearance', 'entire attention/indexing path is GPU-resident', '124 verified members, separate from 200', 'No new observation timestamp', 'does not prove the baseline is unhealthy or healthy now', 'No new trace, benchmark, landmark or deployment']) assert.ok(pathReview.limitation.includes(value), value);
assert.match(pathReview.next, /matching RAW-clock calibration/);
assert.match(pathReview.next, /intrusive trace timing separate from clean performance ranking/);
const faAudit = data.journal.find(entry => entry.id === 'clean-fa-raw-audit');
assert.equal(faAudit.category, 'measured');
assert.equal(faAudit.source, 'clean-fa-audit');
for (const value of ['9948fd8', '30,028-byte', '4,967,261-byte', '200 member hashes', 'two byte-identical', '72 measured requests', '72 separate full-shape warmups', '8,090/512', '1,940/1,024', '8,091/512', '8.23%', '8.63%', '8.83%', '2/12, 0/12, 1/12', '0/12, 2/12, 0/12', '1.038168', '1.010056', 'All six scored preflights fail only FIFO', 'All 36 matched output-stream comparisons diverge', 'no newer observation timestamp']) assert.ok(faAudit.observation.includes(value), value);
for (const value of ['not a second-reviewer endorsement', 'stale 28,756-byte', 'effective JIT/cache state was not independently observed', 'not tail qualification', 'no probability capture or common-prefix replay', 'No new device trace', 'Publication does not advance']) assert.ok(faAudit.limitation.includes(value), value);
const faPrefill = data.journal.find(entry => entry.id === 'clean-fa-prefill-audited');
assert.equal(faPrefill.category, 'measured');
assert.equal(faPrefill.source, 'clean-fa-audit');
for (const value of ['six matched observations per cell', '325.6 → 382.5', '272.9 → 322.0', '347.8 → 348.4', '326.2 → 334.8', '17.5%/17.9%', '0.2%/2.6%', 'median of per-request', 'separately pooled medians', '44 seconds']) assert.ok(faPrefill.observation.includes(value), value);
for (const [ratio, gain] of [[1.1750582413476804, '17.5'], [1.1790274705719082, '17.9'], [1.0016056351277351, '0.2'], [1.0257145361931175, '2.6']]) assert.equal(((ratio - 1) * 100).toFixed(1), gain);
assert.equal(((322.0275539716989 / 272.9172206055388 - 1) * 100).toFixed(1), '18.0');
for (const value of ['not ratios of pooled medians', '2K prompt median rows were not exported and remain session-only', 'excludes earlier admission/queue waiting', 'not establish a scheduling or kernel cause']) assert.ok(faPrefill.limitation.includes(value), value);
const completedScreen = data.journal.find(entry => entry.id === 'clean-fa-completed-checkin');
assert.equal(completedScreen.category, 'investigating');
assert.equal(completedScreen.source, 'clean-fa-screen');
for (const value of ['20:04:05 UTC', 'all 6 launches', '72 measured requests', '72 separate warmups', '19:12:36', '19:13:17', '12 measured requests per arm/pass', '16.276625 → 17.714464', '8.23%', '8.63%', '8.83%', '1.038168', '3.82%', '1.010056', '1.01%', 'All six scored preflights fail FIFO', 'Restoration and baseline health were checked', 'manifest covering 200 files']) assert.ok(completedScreen.observation.includes(value), value);
assert.equal(((17.71446431105718 / 16.276625203670537 - 1) * 100).toFixed(2), '8.83');
assert.equal(((1.0381676212276107 - 1) * 100).toFixed(2), '3.82');
assert.equal(((1.010056144914905 - 1) * 100).toFixed(2), '1.01');
assert.match(completedScreen.limitation, /not independently audited raw evidence/);
assert.match(completedScreen.limitation, /session-only, not reviewed member-hash verification/);
assert.match(completedScreen.limitation, /First-use\/JIT review remains pending/);
assert.match(completedScreen.limitation, /Content-chunk gaps are not guaranteed single-token gaps/);
assert.match(completedScreen.limitation, /No landmark or deployment/);
const completedPrefill = data.journal.find(entry => entry.id === 'clean-fa-prefill-completed');
assert.equal(completedPrefill.category, 'investigating');
assert.equal(completedPrefill.source, 'clean-fa-prefill');
for (const value of ['three completed counterbalanced', 'six observations per cell', 'matched uncached prompts', 'warmup excluded', '326 → 383', '24.85 → 21.15', '25.29 → 21.49', '273 → 322', '29.64 → 25.12', '51.08 → 44.02', '363 → 404', '5.34 → 4.80', '5.71 → 5.05', '362 → 406', '5.35 → 4.78', '5.72 → 5.04', '348 → 348', '23.26 → 23.22', '23.36 → 23.32', '326 → 335', '24.80 → 24.17', '24.90 → 24.26']) assert.ok(completedPrefill.observation.includes(value), value);
assert.match(completedPrefill.limitation, /source-session figures, not independently recomputed values or a reviewed numeric export/);
assert.match(completedPrefill.limitation, /No newer observation timestamp/);
assert.match(completedPrefill.limitation, /not isolated GPU-kernel throughput/);
assert.match(completedPrefill.limitation, /does not establish exactly zero change/);
assert.match(completedPrefill.limitation, /FIFO failure and reported stall regressions remain/);
const matchedProgress = data.journal.find(entry => entry.id === 'clean-fa-matched-progress');
assert.equal(matchedProgress.category, 'investigating');
assert.equal(matchedProgress.source, 'clean-fa-screen');
for (const value of ['19:07:28 UTC', '5 of 6', '64 of 72', 'all 72 warmup', '12 measured requests per arm/pass', '48 across', '16.331709 → 17.675311', '16.298723 → 17.704945', '8.23%', '8.63%', '16.276625', 'All six scored preflights retain FIFO failure', 'off/on, on/off, off/on']) assert.ok(matchedProgress.observation.includes(value), value);
assert.match(matchedProgress.limitation, /not independently audited raw evidence/);
assert.match(matchedProgress.limitation, /Final restoration, raw backup and independent audit remain unverified/);
assert.match(matchedProgress.limitation, /neither per-user decode nor prefill speed/);
assert.match(matchedProgress.limitation, /No final screen, landmark or deployment/);
for (const [off, on, gain] of [[16.331708803349674, 17.67531055522817, '8.23'], [16.298722657384666, 17.70494460680366, '8.63']]) assert.equal(((on / off - 1) * 100).toFixed(2), gain);
const prefillProgress = data.journal.find(entry => entry.id === 'clean-fa-prefill-progress');
assert.equal(prefillProgress.category, 'investigating');
assert.equal(prefillProgress.source, 'clean-fa-prefill');
for (const value of ['two completed matched', 'four observations per table cell', 'identical uncached prompts', 'warmup excluded', '326 → 383', '25.28 → 21.49', '273 → 322', '51.07 → 43.99', '363 → 405', '5.71 → 5.05', '348 → 348', '23.36 → 23.32', '326 → 335', '24.89 → 24.26', 'about 44 seconds']) assert.ok(prefillProgress.observation.includes(value), value);
assert.match(prefillProgress.limitation, /source-session figures, not independently recomputed medians or a reviewed numeric export/);
assert.match(prefillProgress.limitation, /no newer observation timestamp/);
assert.match(prefillProgress.limitation, /not isolated GPU-kernel throughput/);
assert.match(prefillProgress.limitation, /generated output, not prefill/);
assert.match(prefillProgress.limitation, /known FIFO failure persists/);
const cleanScreen = data.journal.find(entry => entry.id === 'clean-fa-screen-progress');
assert.equal(cleanScreen.source, 'clean-fa-screen');
assert.equal(cleanScreen.category, 'investigating');
for (const value of ['17:44:54UTC', '17:44:06', '1of6', '12of72', '16.331709', '16warmup', '4in the active arm', '72warmup and72measured', 'off/on,on/off,off/on', '91local', '78applicable Linux']) assert.ok(cleanScreen.observation.includes(value));
assert.match(cleanScreen.observation, /no FA-on timing comparison has completed/);
assert.match(cleanScreen.observation, /Both first-pass scored checks retain the known FIFO failure/);
assert.match(cleanScreen.limitation, /not independently audited raw evidence or a matched off\/on gain/);
assert.match(cleanScreen.limitation, /warmup does not prove every measured operation is free of first-use compilation/);
assert.match(cleanScreen.limitation, /Final restoration,raw backup and independent audit are pending/);
assert.equal((16.331708803349674).toFixed(6), '16.331709');
const compact = data.journal.find(entry => entry.id === 'compact-attention-result');
assert.equal(compact.source, 'compact-attention-diagnostic');
assert.equal(compact.category, 'measured');
for (const value of ['four completed requests', '1,938input', '256outputs', '50MiB/300-second', '1,360,207', '1,283,405', '1.001002/1.000916', '12CPU', '12SYCL', '454,762', '124verified', '16:03:11UTC', '16:02:28UTC', '92ec96d']) assert.ok(compact.observation.includes(value));
assert.ok(1360207 < 50 * 1024 * 1024 && 1283405 < 50 * 1024 * 1024);
assert.match(compact.limitation, /now published in private92ec96d/);
assert.match(compact.limitation, /Missing CPU key\/query signatures do not independently certify/);
assert.match(compact.limitation, /Output-token sequences differ in both slots/);
assert.match(compact.limitation, /no clean timing comparison,causal speed gain or deployment came from this diagnostic/);
assert.match(compact.limitation, /Earlier failed full-graph run remains failed/);
assert.match(compact.next, /Three matched gains of 8.23%, 8.63% and 8.83%/);
assert.match(compact.next, /Restoration was checked; effective JIT\/cache equality and quality equivalence remain unestablished/);
assert.match(completedScreen.status, /Historical completion/);
assert.match(completedScreen.next, /Superseded by clean-fa-raw-audit/);
assert.match(completedPrefill.status, /Historical session prefill/);
assert.match(completedPrefill.next, /Do not silently promote/);
assert.match(matchedProgress.status, /Historical two-pass/);
assert.match(matchedProgress.next, /Superseded by clean-fa-completed-checkin/);
assert.match(prefillProgress.status, /Historical two-pass/);
assert.match(prefillProgress.next, /Superseded by clean-fa-prefill-completed/);
assert.match(cleanScreen.status, /Historical startup/);
assert.match(cleanScreen.next, /Superseded by clean-fa-matched-progress/);
assert.match(compact.observation, /byte-identical audit reproduction/);

const rawAudit = data.journal.find(entry => entry.id === 'confirmation-raw-audit');
assert.equal(rawAudit.source, 'confirmation-audit');
assert.equal(rawAudit.category, 'measured');
for (const value of ['10,192,674', '256file', '108requests', '8,090/512', '1,940/1,024', '8,091/512', '16.186382/17.490845/16.231774', '1.00504', '1.01683', '80repeated', 'interference12,single decode0']) assert.ok(rawAudit.observation.includes(value));
assert.match(rawAudit.limitation, /not a second independent reviewer/);
assert.match(rawAudit.limitation, /cannot rank original-runtime candidates/);
assert.match(rawAudit.limitation, /source-predicted in this audit/);
const attribution = data.journal.find(entry => entry.id === 'attention-fallback-attribution');
assert.equal(attribution.source, 'attention-attribution');
assert.equal(attribution.category, 'investigating');
for (const value of ['1.000740', '12QSA', '12CPU splits', '18MiB', '48KiB', '12SYCL splits', '384KiB', '0reserve markers', '53,263,990', '52,428,800', '14:35:47', '14:36:31', '9,156,390', '117file']) assert.ok(attribution.observation.includes(value));
assert.equal(50 * 1024 * 1024, 52428800);
assert.ok(53263990 > 52428800);
assert.match(attribution.observation, /FA-on cases did not run/);
assert.match(attribution.limitation, /run remains failed/);
assert.match(attribution.limitation, /Assignment occurrences are not kernel counts/);
assert.match(attribution.limitation, /does not measure fallback cost/);
assert.match(attribution.limitation, /remote report-fixture test failure is preserved/);
const checkin = data.journal.find(entry => entry.id === 'confirmation-completed-checkin');
assert.equal(checkin.source, 'confirmation-checkin');
assert.equal(checkin.category, 'investigating');
for (const value of ['13:48:17UTC', '36requests per arm', '108total', '16.186', '17.491', '16.232', '8.0590%', '7.7568%', '1.005044', '1.016830', '51,248/40,863/30,207/16,762', '45.7%', '9.8%', '4.4–4.5%', '2.4–2.5%']) assert.ok(checkin.observation.includes(value));
assert.equal(((17.49084516719363 / 16.186381935275467 - 1) * 100).toFixed(1), '8.1');
assert.equal(((17.49084516719363 / 16.2317741269319 - 1) * 100).toFixed(1), '7.8');
assert.match(checkin.limitation, /not published raw evidence or independent request-level reanalysis/);
assert.match(checkin.limitation, /Device-event counts are not kernel counts/);
assert.match(checkin.limitation, /Whole-request overhead is not per-window overhead/);
assert.match(checkin.limitation, /At this historical check-in,raw backup verification and request-level audit remained pending/);
assert.match(checkin.limitation, /not a verified backup/);
const resolved = data.journal.find(entry => entry.id === 'scoped-blocker-outcomes');
assert.equal(resolved.source, 'blocker-resolution');
assert.equal(resolved.category, 'measured');
for (const value of ['1,057outputs/29.885764s', '42outputs/1.644098s', 'absolute quality remained false', '13timestamp-query errors', '407-input/8-output', '50,142kernel', '51,248device', 'zero profiler errors', '1.715338/1.709419s', '2.487268s', '45.25%', '23.05%', '112and317file', '374,992-byte', '3,146,892-byte', '06:21:36', '06:22:46']) assert.ok(resolved.observation.includes(value));
const traceRatio = 2.4872676060767844 / ((1.715338289970532 + 1.709418936050497) / 2);
assert.ok(Math.abs(traceRatio - 1.452521999036151) < 1e-12);
assert.equal(((traceRatio - 1) * 100).toFixed(2), '45.25');
assert.match(resolved.limitation, /Both configurations still fail absolute quality/);
assert.match(resolved.limitation, /one control\/trace\/control triplet/);
assert.match(resolved.limitation, /does not certify precise cross-device overlap/);
assert.match(resolved.limitation, /Instrumented results are excluded from speed ranking/);
assert.match(resolved.limitation, /Neither failed compatibility switch is a fix/);
const confirmation = data.journal.find(entry => entry.id === 'confirmation-restart');
assert.equal(confirmation.source, 'confirmation-progress');
assert.equal(confirmation.category, 'investigating');
for (const value of ['06:49:34UTC', '06:52:16UTC', '36measured requests', '12user/slot/role', '108requests if complete', 'Original runtime']) assert.ok(confirmation.observation.includes(value));
assert.match(confirmation.limitation, /Planned requests are not completed samples/);
assert.match(confirmation.limitation, /new raw backups are pending/);
assert.match(confirmation.limitation, /deployment is disabled/);
const qualityStop = data.journal.find(entry => entry.id === 'reference-quality-stop');
assert.equal(qualityStop.source, 'reference-quality-failure');
assert.equal(qualityStop.category, 'measured');
for (const value of ['42completion tokens', '256allowed', 'independently recomputed', '04:58:20', '04:59:53', '36,913', '29file', 'd7ba82f']) assert.ok(qualityStop.observation.includes(value));
assert.match(qualityStop.observation, /No candidate or confirmation timings ran/);
assert.match(qualityStop.limitation, /not truncation,a candidate regression,general model accuracy/);
const diagnostics = data.journal.find(entry => entry.id === 'blocker-diagnostic-progress');
assert.equal(diagnostics.source, 'blocker-diagnostics');
assert.equal(diagnostics.category, 'investigating');
for (const value of ['untimed', 'five bounded quality probes', '5.1seconds', '62milliseconds', '50-second', '1.72seconds', '85local', '72affected Linux']) assert.ok(diagnostics.observation.includes(value));
assert.match(diagnostics.limitation, /not a reviewed numeric export/);
assert.match(diagnostics.limitation, /original failure stays a failure/);
assert.match(diagnostics.limitation, /new confirmation subsequently has a published raw-record recomputation and verified backup/);
const screen = data.journal.find(entry => entry.id === 'scheduling-screen-results');
assert.equal(screen.source, 'scheduling-results');
assert.equal(screen.category, 'measured');
for (const value of ['144requests', 'six configurations', '12requests/configuration/pass', '8,090input/512', '1,940/1,024', '8,091/512', '16.073/16.090', '17.527/17.488', '17.770/17.736', '21.879/21.822', '22.378/22.429', '19.269/19.362', '1.017,3.659,1.989,2.008,0.499', '0/12', '2.160', '4,492,782', '134file']) assert.ok(screen.observation.includes(value));
assert.equal(((17.52734839475879 / 16.07327171091382 - 1) * 100).toFixed(1), '9.0');
assert.equal(((22.428694623606287 / 16.089986694507257 - 1) * 100).toFixed(1), '39.4');
assert.match(screen.limitation, /Every case remains service-ineligible/);
assert.match(screen.limitation, /Client emission-interval overlap is not proof of simultaneous GPU kernels/);
assert.match(screen.limitation, /not per-user decode/);
const blocked = data.journal.find(entry => entry.id === 'trace-and-confirmation-stop');
assert.equal(blocked.source, 'followup-blockers');
for (const value of ['1.005', '712,652', '1,566classified copy', 'zero classified kernels', '1,937input/256output', '11.066812', '18.202262', '04:49:16', '04:52:31', '04:57:17', '70file', '156,662']) assert.ok(blocked.observation.includes(value));
assert.match(blocked.observation, /untimed session evidence/);
assert.match(blocked.observation, /no candidate timing ran/);
assert.match(blocked.limitation, /No collected kernels does not mean no GPU computation/);
assert.match(blocked.limitation, /not evidence of a candidate regression/);
assert.match(blocked.limitation, /separate published numeric record and independently recomputed oracle/);
const calibration = data.journal.find(entry => entry.id === 'clock-domain-validation');
assert.equal(calibration.source, 'clock-validation');
assert.equal(calibration.category, 'measured');
for (const value of ['two captures', 'four GPUs', 'eight active kernels', '16.002456240', '16.002478133', '16/16', '0/16', '10-second', '02:48:06UTC', '305,074', '168file', '31,149', '37file']) assert.ok(calibration.observation.includes(value));
assert.match(calibration.observation, /BOOTTIME-derived epoch origin to RAW timestamps/);
assert.match(calibration.observation, /buffer flushes when full,not a drop-oldest ring/);
assert.match(calibration.observation, /missing-header build failed before capture/);
assert.match(calibration.limitation, /not full-model GPU timelines or throughput results/);
assert.match(calibration.limitation, /do not certify precise cross-device overlap/);
assert.match(calibration.limitation, /not corrected or requalified/);
assert.match(calibration.limitation, /stage restoration is not current baseline-serving status/);
assert.match(calibration.limitation, /excluded from the completed raw-clock backup/);
const scheduling = data.journal.find(entry => entry.id === 'scheduling-screen-progress');
assert.equal(scheduling.source, 'scheduling-progress');
assert.equal(scheduling.category, 'investigating');
for (const value of ['12-request', '16.0733', 'six configurations', '144requests if complete', '16K per slot', 'as a bundle']) assert.ok(scheduling.observation.includes(value));
assert.match(scheduling.limitation, /not a reviewed final per-request export/);
assert.match(scheduling.limitation, /no new performance gain,landmark result or deployment was established/);
assert.match(scheduling.limitation, /later audit verifies both passes and the134-file screen backup/);
assert.deepEqual(journalView([], 'all'), { visibleIds: [], total: 0 });
for (const category of ['all', 'measured', 'investigating', 'next']) {
  const matching = data.journal.filter(entry => category === 'all' || entry.category === category);
  assert.deepEqual(journalView(data.journal, category).visibleIds, matching.slice(0, 6).map(entry => entry.id));
  assert.equal(journalView(data.journal, category).total, matching.length);
  assert.deepEqual(journalView(data.journal, category, true).visibleIds, matching.map(entry => entry.id));
}
assert.throws(() => journalView(data.journal, 'unknown'));
assert.equal(journalView(data.journal).visibleIds.includes('precision'), false);
assert.equal(journalView(data.journal, 'all', true).visibleIds.includes('precision'), true);
const mtpResult = data.journal.find(entry => entry.id === 'mtp-two-user-result');
assert.equal(mtpResult.source, 'research-audit');
for (const value of ['108 requests', '36 requests per arm', '12 user/slot/role groups', '8,090', '1,940/1,024', '8,091/512', '16.174', '14.924', '14.192', '0.903', '0.847', '10,730/13,790', '15,748/35,036']) assert.ok(mtpResult.observation.includes(value));
assert.equal(((1 - 14.92408102889409 / 16.174336383766363) * 100).toFixed(1), '7.7');
assert.equal(((1 - 14.191930133607233 / 16.174336383766363) * 100).toFixed(1), '12.3');
assert.match(mtpResult.limitation, /not per-user decode speed/);
assert.match(mtpResult.limitation, /wall time excludes template application/);
assert.match(mtpResult.limitation, /not a universal rejection of MTP/);
const clockAudit = data.journal.find(entry => entry.id === 'trace-clock-audit');
for (const value of ['1,824,195', '201', '4.0976', '15.3755', '15.3543', '14.1495']) assert.ok(clockAudit.observation.includes(value));
assert.match(clockAudit.observation, /ring-buffer loss is not established/);
assert.match(clockAudit.limitation, /Do not repair timestamps by subtracting/);
assert.match(clockAudit.limitation, /cross-device clock alignment remained unresolved/);
const charter = data.journal.find(entry => entry.id === 'research-frontier');
assert.equal(charter.source, 'research-charter');
assert.equal(charter.category, 'next');
assert.match(charter.observation, /measurement validity, research findings and deployment eligibility/);
assert.match(charter.limitation, /not installed, queued or executed/);
assert.match(charter.limitation, /Correctness and safety remain boundaries/);
const quality = data.journal.find(entry => entry.id === 'mtp-quality-progress');
assert.equal(quality.source, 'quality-progress');
assert.equal(quality.category, 'investigating');
for (const value of ['three arms', 'two exact arithmetic', 'one exact JSON', 'one exact label recall', 'four long-form', '256-output budgets', '36 requests each planned']) assert.ok(quality.observation.includes(value));
assert.match(quality.observation, /At that historical status, two-user qualification was reported running/);
assert.match(quality.limitation, /not observed output counts/);
assert.match(quality.limitation, /not establish broad reasoning, prose\/code correctness/);
assert.match(quality.limitation, /subsequent November 20 audit records both MTP service-gate and recovered wall-floor failures/);
const retained = data.journal.find(entry => entry.id === 'trace-retained-review');
assert.equal(retained.source, 'trace-review');
for (const value of ['5,220,901', '59,173,490', '36,210,281', '~4 seconds', '~50-second', '4,096-event', '0.00 ms', 'all six device pairs', '82.6–82.9%', '367.8ms']) assert.ok(retained.observation.includes(value));
assert.match(retained.limitation, /host analysis is unavailable, not zero/);
assert.match(retained.limitation, /do not prove GPUs never overlap/);
assert.match(retained.limitation, /Summed kernel durations are not request wall time/);
assert.match(retained.limitation, /copy events do not prove physical PCIe routes/);
const probability = data.journal.find(entry => entry.id === 'probability-findings');
assert.equal(probability.source, 'probability-analysis');
for (const value of ['0.0048275','0.0071201','0.4208889','0.1347598']) assert.ok(probability.observation.includes(value));
assert.match(probability.observation, /nine requests/);
assert.match(probability.observation, /no model rerun/);
assert.match(probability.limitation, /signed pairwise preference changes by about0.55565/);
assert.match(probability.limitation, /later completed two-user audit reports both MTP arms failed service and wall-floor gates/);
const offProseGap = -0.9041317701339722 - (-1.325020670890808);
const mtpProseGap = -1.055277943611145 - (-1.190037727355957);
assert.ok(Math.abs(offProseGap + mtpProseGap - 0.555648684501648) < 1e-12);
const diagnosis = data.journal.find(entry => entry.id === 'token-divergence');
assert.equal(diagnosis.source, 'token-diagnosis');
assert.match(diagnosis.observation, /18 diagnostic requests/);
assert.match(diagnosis.observation, /zero-based token0 on reasoning and16 on prose/);
assert.match(diagnosis.limitation, /does not by itself prove global quality/);
assert.match(diagnosis.next, /newer bounded probability findings/);
const salvage = data.journal.find(entry => entry.id === 'trace-salvage');
assert.match(salvage.observation, /45,056 and50,902/);
assert.match(salvage.limitation, /exact rejection mechanism and a repaired validator are not established/);
assert.match(salvage.limitation, /verified local backup of both raw files/);
assert.match(salvage.limitation, /Ring-buffer loss is not established/);
const audit = data.journal.find(entry => entry.id === 'speculative-install-audit');
assert.equal(audit.source, 'speculative-audit');
assert.equal(audit.category, 'investigating');
assert.match(audit.observation, /installed version stripped both sides/);
assert.match(audit.limitation, /169 GB target shards were not fully rehashed/);
assert.match(audit.limitation, /not proof of cross-path bit identity/);
assert.match(audit.limitation, /untimed source-session audit/);
assert.match(audit.next, /not only text formatting/);
const speculative = data.journal.find(entry => entry.id === 'speculative-outcome');
assert.equal(speculative.source, 'speculative-screen');
assert.match(speculative.observation, /12 requests/);
assert.match(speculative.observation, /18:50:39 UTC/);
assert.match(speculative.observation, /120 accepted of135 drafted/);
assert.match(speculative.observation, /18:54:06/);
assert.match(speculative.limitation, /not correctness or a speedup/);
assert.match(speculative.limitation, /Rejected long-form responses were not preserved/);
assert.match(speculative.limitation, /not earlier raw GPU traces/);
const trace = data.journal.find(entry => entry.id === 'trace-clock-review');
assert.equal(trace.source, 'trace-status');
assert.match(trace.observation, /17:51:27 UTC/);
assert.match(trace.observation, /59,173,490-byte/);
assert.match(trace.limitation, /remains unresolved, not a proven gate-only error/);
assert.match(trace.limitation, /raw-trace local backup/);
assert.match(trace.limitation, /not current live health/);
const mtp = data.journal.find(entry => entry.id === 'mtp-feasibility');
assert.equal(mtp.category, 'investigating');
assert.match(mtp.limitation, /failed exact greedy output agreement/);
assert.match(mtp.observation, /self-contained Q8_0 head, 4,137,429,120 bytes/);
assert.match(mtp.observation, /66 local checks/);
assert.match(mtp.observation, /does not find the cross-model tensor-borrowing support/);
assert.match(mtp.observation, /MTP loaded and ran/);
assert.match(mtp.limitation, /smaller shared-head loader limitation/);
const backend = data.journal.find(entry => entry.id === 'backend-results');
for (const value of ['596.511', '6.186', '3.346', '634.673', '7.267', '3.162', '739.047', '35.719', '2.720']) assert.ok(backend.observation.includes(value));
assert.match(backend.observation, /three 1,955-input \/ 512-output/);
assert.match(backend.limitation, /not final two-user qualification/);
const qualification = data.journal.find(entry => entry.id === 'qualification-result');
assert.match(qualification.observation, /36 requests per variant across 12 required groups/);
assert.match(qualification.observation, /1.564s versus 0.751s/);
assert.match(qualification.limitation, /not guaranteed individual tokens/);
assert.match(data.journal.find(entry => entry.id === 'trace-flush-gate').observation, /only after process exit/);
assert.match(data.journal.find(entry => entry.id === 'trace-flush-gate').limitation, /controlled-probe pass at 17:41:25/);
const preparation = data.journal.find(entry => entry.id === 'api-trace-preparation');
assert.equal(preparation.category, 'measured');
assert.equal(preparation.source, 'continuation-v4');
assert.match(preparation.observation, /60 local checks, 36 affected Linux checks, and two headless-preparation checks/);
assert.match(preparation.observation, /handoff then passed around 17:04 UTC/);
assert.match(preparation.limitation, /failed timestamp\/window validation/);
assert.match(data.journal.find(entry => entry.id === 'execution-capture').observation, /15,462/);
assert.match(data.journal.find(entry => entry.id === 'execution-capture').limitation, /not GPU kernel durations/);
assert.match(data.journal.find(entry => entry.id === 'slot-attribution').observation, /14:37:55/);
assert.match(data.journal.find(entry => entry.id === 'slot-attribution').limitation, /rejected both optimized controls/);
assert.match(data.journal.find(entry => entry.id === 'gpu-event-probe').limitation, /not a full-model GPU timeline/);
assert.match(data.journal.find(entry => entry.id === 'backends').observation, /API-only build resolved it/);
assert.match(data.comparison.control, /Q8_0/);
assert.match(data.comparison.caveat, /quality equivalence is not established/);
assert.match(data.journal.find(entry => entry.id === 'fairness').limitation, /No optimized winner was deployed/);
assert.match(data.journal.find(entry => entry.id === 'context').limitation, /compilation/);
assert.match(data.journal.find(entry => entry.id === 'engram').limitation, /not established/);
assert.match(data.journal.find(entry => entry.id === 'backends').limitation, /No measured Vulkan/);
for (const metric of ['prefill', 'decode', 'ttft']) {
  const view = comparisonView(data.comparison, metric);
  assert.ok(view.values.every(item => item.width > 0 && item.width <= 100));
  assert.equal(view.values[0].value, data.comparison.variants[0][metric]);
  assert.ok(view.ceiling >= Math.max(...view.values.map(item => item.value)));
}
assert.equal((comparisonView(data.comparison, 'prefill').difference * 100).toFixed(1), '12.1');
assert.equal((comparisonView(data.comparison, 'decode').difference * 100).toFixed(1), '3.3');
assert.equal((comparisonView(data.comparison, 'ttft').difference * 100).toFixed(1), '10.5');
assert.throws(() => comparisonView(data.comparison, 'unknown'));
for (const change of [
  copy => { copy.comparison.variants[0].prefill = NaN; },
  copy => { copy.comparison.variants[0].decode = -1; },
  copy => { copy.comparison.variants[1].name = copy.comparison.variants[0].name; },
  copy => { copy.comparison.requestsPerVariant = 0; },
  copy => { copy.tracks = []; },
  copy => { copy.tracks[1].id = 'qwen'; },
  copy => { copy.tracks[1].reviewedThrough = 'invalid'; },
  copy => { copy.comparison.track = 'inkling'; },
  copy => { copy.journal[0].track = 'unknown'; },
  copy => { delete copy.journal[0].track; },
  copy => { copy.journal[0].source = 'missing'; },
  copy => { copy.journal[0].category = 'live'; },
  copy => { copy.journal[0].mechanism = 'unknown'; },
  copy => { copy.journal[0].id = '../unsafe'; },
  copy => { copy.journal[1].id = copy.journal[0].id; },
  copy => { copy.snapshot = 'invalid'; },
  copy => { copy.reviewedThrough = 'invalid'; },
  copy => { copy.reviewedThrough = '2026-11-19T07:00:00Z'; },
  copy => { copy.sources[0].id = copy.sources[1].id; }
]) {
  const copy = structuredClone(data);
  change(copy);
  assert.throws(() => validateResearch(copy));
}
const html = readFileSync(resolve(root, 'index.html'), 'utf8');
const css = readFileSync(resolve(root, 'styles.css'), 'utf8');
const js = readFileSync(resolve(root, 'app.js'), 'utf8');
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
assert.equal(new Set(ids).size, ids.length, 'Duplicate HTML ids');
assert.equal([...html.matchAll(/class="source-entry" id="source-/g)].length, data.sources.length);
assert.ok(ids.includes('journal-more'));
for (const id of ['models', 'ctrl', 'inkling', 'model-filters', 'journal-empty']) assert.ok(ids.includes(id));
assert.ok(html.indexOf('id="models"') < html.indexOf('id="ctrl"'));
assert.ok(html.indexOf('id="ctrl"') < html.indexOf('id="inkling"'));
for (const value of ['Three models · One platform', 'data-track-filter="ctrl"', '187.18<small> tok/s', '499.81<small> tok/s', 'Quality and scores remain unverified.', 'no admitted requests or speed result', 'zero drafted tokens despite requested MTP-1', 'Exact burst boundaries were not saved', 'not CTRL topology or recorded traces']) assert.ok(html.includes(value), value);
for (const id of ctrlIds) {
  const source = data.sources.find(item => item.id === id);
  const escaped = source.detail.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#x27;');
  assert.ok(html.includes(`<p>${escaped}</p>`), `Static CTRL source differs: ${id}`);
  assert.ok(js.includes(`'${id}'`), `Missing CTRL source order: ${id}`);
}
assert.match(chapters.find(chapter => chapter.id === 'precision').discovery, /tokens match within each quant but differ across quants/i);
for (const value of ['0.81<small> s', 'Cached direct follow-up and revisit are faster.', '10.911 / 10.952', '0.806 / 0.843', '12/15 strict passes', 'This first attempt is not a valid effective 8 GiB comparison', 'latest completed', '03:59:34']) assert.ok(html.toLowerCase().includes(value.toLowerCase()), value);
assert.match(chapters.find(chapter => chapter.id === 'context').discovery, /clamped to 4 GiB and excluded/);
for (const value of ['0.44<small> s', '1.218 / 1.272', '0.751 / 0.778', 'Different', 'XeBit4-Preview', 'No definitive fastest-quant verdict.', 'not 15 independent tasks', 'separate cache-patched engine with effective 8 GiB']) assert.ok(html.includes(value), value);
for (const value of ['209.64 tok/s', '213.98 tok/s', '220.55 tok/s', '0.48%', '144 measured requests and 72 warmups', 'Recovered HTTP result; capacity remains unqualified.', 'No four/eight-user expansion', '40.96 GB BF16 PLE table']) assert.ok(html.includes(value), value);
assert.match(chapters.find(c => c.id === 'precision').discovery, /control drift and the two-input sample/);
assert.match(html, /source-reported newer-loader compatibility, which is not independently inspected or runtime-qualified/);
assert.match(html, /CTRL model outcomes reach December 7, 18:44:39 UTC/);
assert.match(html, /This public atlas contains curated findings, not raw research exports/);
assert.doesNotMatch(html, /CTRL local archive outcomes reach December 7, 05:29:01 UTC/);
for (const value of ['8.184 / 11.550 s', '5.655 / 9.755 s', 'Two Users. Not A Qualified Service.', '3/4meet the no-stale-mention rule', '18:44:39Z']) assert.ok((html + JSON.stringify(data)).includes(value), value);
assert.match(chapters.find(c => c.id === 'fairness').discovery, /not exact decoding slots or a hardware ceiling/);
assert.match(chapters.find(c => c.id === 'context').discovery, /direct growth regresses/);
assert.match(html, /not a head-to-head speed ranking/);
assert.match(html, /One active GPU, not four/);
assert.match(html, /not an Inkling topology or captured trace/);
assert.match(html, /no closing control/);
assert.match(css, /\.table-scroll\{[^}]*overflow-x:auto/);
assert.match(js, /data-track-filter="all"/);
assert.match(js, /journalView\(data.journal, category, journalExpanded, journalTrack\)/);
assert.ok(html.indexOf('id="approach"') < html.indexOf('id="latest"'), 'Research question must precede findings');
assert.ok(html.indexOf('id="experiments"') < html.indexOf('id="platform"'), 'Hardware detail stays after explorer');
assert.match(html, /Not Just “Does It Fit\?”/);
assert.match(html, /a piece of text, not necessarily a whole word/);
assert.match(html, /means processing the question and its context/);
assert.match(html, /means producing the answer/);
assert.match(html, /total output produced over time/);
assert.equal([...html.matchAll(/Test settings and numbers/g)].length, 3);
assert.equal([...html.matchAll(/Technical next step/g)].length, 3);
assert.match(html, /Q6 \/ Q8 PLE/);
assert.match(html, /Balanced b256\/ub128/);
assert.match(html, /1\.7% worse/);
assert.match(html, /2\.008×/);
assert.match(html, /2\.160× reference/);
assert.equal(comparisonView(data.comparison, 'prefill').title, 'Processing the question');
assert.equal(comparisonView(data.comparison, 'decode').title, 'Producing the answer');
assert.equal(comparisonView(data.comparison, 'ttft').title, 'Wait for the first output');

assert.match(js, /for \(let details = target.closest\('details'\)/);

for (const source of data.sources) assert.ok(ids.includes(`source-${source.id}`), `Missing static source ${source.id}`);
assert.match(html, /17:32:37 UTC/);
assert.match(html, /Neither|No optimized winner deployed/);
assert.match(html, /15,462/);
for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
  const url = match[1];
  if (url.startsWith('#')) assert.ok(url === '#' || ids.includes(url.slice(1)), `Missing anchor ${url}`);
  else if (url.startsWith('https:')) assert.ok(['https://expedient.com/', 'https://huggingface.co/spaces/huggingface/moe-blogpost'].includes(url), `Unexpected external link ${url}`);
  else assert.ok(existsSync(resolve(root, url.split('?')[0])), `Missing asset ${url}`);
}
for (const match of css.matchAll(/url\('([^']+)'\)/g)) assert.ok(existsSync(resolve(root, match[1])), `Missing CSS asset ${match[1]}`);
assert.match(css, /prefers-reduced-motion/);
assert.match(css, /\.evidence-content\{[^}]*overflow-wrap:anywhere/);
assert.match(html, /styles\.css\?v=12/);
for (const value of ['source-inkling-w4-only-failure', 'source-inkling-aligned-w4-screen', 'Earlier 61.35 aligned screen [91]', 'does not isolate the incremental W4 benefit']) assert.ok(html.includes(value), value);
assert.match(chapters.find(chapter => chapter.id === 'kernels').discovery, /61.97 tok\/s versus its own paired greedy 53.38/);
for (const value of ['source-inkling-aligned-screen', 'One of six prompt medians is 14.59% slower.', 'Paired-control mean median 53.383719', 'W4 drafter-only failure', 'Not an isolated W4 gain over the prior aligned run']) assert.ok(html.includes(value), value);
assert.match(chapters.find(chapter => chapter.id === 'kernels').discovery, /61.35 median decode tok\/s versus paired greedy 53.74/);
for (const value of ['source-inkling-bias-fixtures', 'source-inkling-combined-candidate-report', 'Dated restoration is not live health:', 'neither is continuous health monitoring.', 'Kernel choice versus layout not isolated']) assert.ok(html.includes(value), value);
for (const value of ['source-inkling-depth3-failure', 'source-inkling-row-interventions', 'source-inkling-relative-bias-report', 'Smaller attention tile leaves traces unchanged.', 'Recovered evidence below verifies dated completion/restoration, not present health.']) assert.ok(html.includes(value), value);
assert.match(chapters.find(chapter => chapter.id === 'kernels').discovery, /combined shared-expert\/contiguous-layout diagnostic is now locally verified/);
for (const value of ['source-inkling-speculative-gates', 'source-inkling-spec-prefix', 'No admitted speculative speed.', 'Observer failure and token failure remain separate.']) assert.ok(html.includes(value), value);
assert.match(chapters.find(chapter => chapter.id === 'kernels').discovery, /neither candidate is speed-admitted/);
for (const value of ['61.97<small> tok/s', '3.12<small>k tok/s', 'Quality remains unverified.', 'source-inkling-clean-baseline', 'Historical FP8 observation [70]', '3,302.60 / 3,296.36']) assert.ok(html.includes(value), value);
assert.match(chapters.find(chapter => chapter.id === 'kernels').discovery, /December 1 clean greedy screen records 53.75/);
for (const value of ['source-inkling-fixed-prefix', 'source-inkling-layer-boundary', 'layer 0 MoE/MLP output', 'fixed-routing work completed below without bypassing the guard']) assert.ok(html.includes(value), value);
assert.match(chapters.find(chapter => chapter.id === 'kernels').discovery, /CPU snapshots alter synchronization/);
for (const value of ['Better Evidence.<br>Before Bigger Claims.', 'JIT during measurement prevents a clean ranking.', '2026-12-01T21:58:42Z', 'not a gain over 241.22', 'source-inkling-measurement-audit', 'source-inkling-new-core-drift']) assert.ok(html.includes(value), value);
assert.match(chapters.find(chapter => chapter.id === 'kernels').discovery, /JIT compilation.*not cleanly validated rankings/);
assert.match(html, /noindex, nofollow/);
assert.match(html, /loaning the gear/);
assert.match(html, /Expedient \+ Intel/);
assert.doesNotMatch(js, /innerHTML|insertAdjacentHTML/);
assert.doesNotMatch(html + js + JSON.stringify(data), /cloud-\d|ssh-ed25519|192\.168\.|ghp_|github_pat_|BEGIN.*PRIVATE KEY/);
assert.deepEqual(chapters.map(chapter => chapter.id), ['routing', 'layout', 'precision', 'engram', 'context', 'fairness', 'kernels']);
for (const chapter of chapters) {
  assert.ok(ids.includes(`experiment-${chapter.id}`), `Missing visual anchor ${chapter.id}`);
  assert.ok(data.sources.some(source => source.id === chapter.source));
  assert.ok(data.journal.some(entry => entry.id === chapter.journal));
  assert.ok(['label', 'title', 'foundation', 'variable', 'discovery', 'limit'].every(key => typeof chapter[key] === 'string' && chapter[key].length > 0));
  assert.equal(chapter.steps.length, 4);
  assert.ok(chapter.steps.every(step => step.length === 2 && step.every(text => typeof text === 'string' && text.length > 0)));
  assert.equal(experimentState(chapter.id, -1).step, 0);
  assert.equal(experimentState(chapter.id, 999).step, 3);
  assert.equal(experimentState(chapter.id, 2).step, 2);
}
assert.equal(new Set(chapters.map(chapter => chapter.id)).size, chapters.length);
assert.equal(sceneDuration, 5200);
assert.equal(handoffDuration, 720);
assert.ok(handoffDuration < sceneDuration / 4);
assert.equal(loopPhase(3300, 2200), .5);
assert.equal(loopPhase(2200, 2200), 0);
assert.equal(loopPhase(-550, 2200), .75);
assert.ok(Math.abs(loopPhase(loopPhase(1750, 2200) * 3000, 3000) - loopPhase(1750, 2200)) < 1e-12);
assert.throws(() => loopPhase(NaN, 2200));
assert.throws(() => loopPhase(0, 0));
assert.throws(() => loopPhase(0, Infinity));
assert.ok(Math.abs(flowFrame(.001).opacity - flowFrame(0).opacity) < .001);
assert.ok(Math.abs(flowFrame(.999).opacity - flowFrame(1).opacity) < .001);
assert.equal(flowFrame(.07).opacity, .5);
assert.deepEqual(flowFrame(-1), { phase: 0, opacity: 0 });
assert.deepEqual(flowFrame(2), { phase: 1, opacity: 0 });
assert.deepEqual(flowFrame(0.5), { phase: 0.5, opacity: 1 });
assert.throws(() => flowFrame(NaN));
assert.throws(() => flowFrame(Infinity));
for (let index = 0; index <= 100; index++) {
  const frame = flowFrame(index / 100);
  assert.ok(frame.phase >= 0 && frame.phase <= 1 && frame.opacity >= 0 && frame.opacity <= 1);
}
assert.match(html, /data-experiment-loop/);
assert.match(html, /data-experiment-speed/);
assert.throws(() => experimentState('unknown'));
assert.throws(() => experimentState('routing', NaN));
assert.throws(() => experimentState('routing', 0.5));
for (const reduced of [true, false]) for (const hidden of [true, false]) for (const inView of [true, false]) {
  assert.equal(motionAllowed({ reduced, hidden, inView }), !reduced && !hidden && inView);
}
for (const entry of data.journal) assert.ok(chapters.some(chapter => chapter.id === entry.mechanism));
assert.match(html, /Conceptual illustration/);
assert.match(html, /Not a measured trace/);
const experiments = readFileSync(resolve(root, 'experiments.js'), 'utf8');
assert.doesNotMatch(experiments, /innerHTML|insertAdjacentHTML|setInterval/);
assert.doesNotMatch(experiments, /cloud-\d|ssh-ed25519|192\.168\.|ghp_|github_pat_/);
assert.doesNotMatch(html + js + experiments + JSON.stringify(data), /restricted-backup-|llama-server\.\d+/);
assert.equal(chapters.find(chapter => chapter.id === 'layout').source, 'clock-validation');
assert.equal(chapters.find(chapter => chapter.id === 'kernels').source, 'inkling-kernel-ladder');
assert.match(html, /aria-label="Explore the research"/);
assert.match(html, /app\.js\?v=67/);
assert.match(js, /experiments\.js\?v=63/);
assert.equal(chapters.find(chapter => chapter.id === 'kernels').journal, 'inkling-kernel-ladder');
assert.match(chapters.find(chapter => chapter.id === 'kernels').discovery, /Inkling-2-Mini \/ vLLM/);
assert.match(chapters.find(chapter => chapter.id === 'kernels').discovery, /local unpublished summaries/);
for (const value of ['02:03:58 UTC', 'nine measured requests plus three excluded warmups', 'FIFO']) assert.ok(html.includes(value));
for (const value of ['80.69', '107.62', 'one of six', 'not a Qwen comparison']) assert.ok(chapters.find(chapter => chapter.id === 'kernels').discovery.includes(value));
assert.match(xePreparation.status, /Historical preparation/);
assert.match(xePreparation.next, /xestrata-built-checkpoint/);
assert.match(engineGate.status, /Historical header review/);
assert.match(html, /six matched observations per cell/);
assert.match(html, /Faster completion, different output/);
assert.match(xeFull.status, /Historical pre-load failures/);
assert.match(xeFull.next, /xestrata-first-request-failure/);
assert.match(html, /42 scalar\/scored answers and 24 structural-only long-form/);
assert.match(html, /new candidate marker captures do not answer that full-model question/);
assert.match(html, /All 36 matched output streams diverge/);
assert.match(html, /17.5%\/17.9% paired/);
assert.match(html, /not ratios of pooled medians/);
assert.doesNotMatch(html, /final FA-on launch is measuring|final matched comparison.*remain pending|clean speed comparison is running|Five of six launches are complete/);
assert.match(html, /initial approximately 2K prompt medians remain session-only, not separately exported audit rows/);
assert.doesNotMatch(html, /The independent audit is unfinished|Three completed comparisons, audit pending/);
assert.doesNotMatch(html, /There is no measured speedup to report yet|no FA-on timing result is complete yet|FA-on is warming up and has no completed timing comparison/);
for (const { id } of data.sources) {
  const source = data.sources.find(item => item.id === id);
  const escaped = source.detail.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#x27;');
  assert.ok(html.includes(escaped), `Static source must match curated evidence: ${id}`);
}
console.log('PASS: measurement provenance, comparison math, input rejection, journal/scene links, seven chapters/28 steps, playback eligibility, safe assets/anchors, and privacy guard.');
