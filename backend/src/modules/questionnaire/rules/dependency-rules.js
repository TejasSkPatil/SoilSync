export function toAnswerMap(answers = []) {
  const map = new Map();
  for (const ans of answers) {
    if (ans && typeof ans.questionId === 'string') {
      map.set(ans.questionId, ans);
    }
  }
  return map;
}

export function isDependencySatisfied(dep, answerMap) {
  const targetAnswer = answerMap.get(dep.questionId);
  if (!targetAnswer || targetAnswer.value === null || targetAnswer.value === undefined) {
    return false;
  }

  const val = targetAnswer.value;

  if (dep.equals !== undefined) {
    return val === dep.equals;
  }

  if (Array.isArray(dep.notIn)) {
    return !dep.notIn.includes(val);
  }

  if (Array.isArray(dep.hasAnyOtherThan)) {
    if (!Array.isArray(val) || val.length === 0) {
      return false;
    }
    return val.some((item) => !dep.hasAnyOtherThan.includes(item));
  }

  return true;
}

export function isQuestionEligible(question, answerMap, soilReport = null) {
  // Skip soil questions if verified soil report already provides that parameter
  if (Array.isArray(question.skipIfSoilHas) && soilReport?.parameters) {
    const soilParams = soilReport.parameters;
    const alreadyVerified = question.skipIfSoilHas.some((key) =>
      soilParams.some(
        (p) =>
          p.key === key &&
          p.value !== null &&
          p.value !== undefined &&
          p.value !== '' &&
          p.verificationStatus !== 'missing'
      )
    );
    if (alreadyVerified) {
      return false;
    }
  }

  if (!Array.isArray(question.dependencies) || question.dependencies.length === 0) {
    return true;
  }

  return question.dependencies.every((dep) => isDependencySatisfied(dep, answerMap));
}

export function pruneObsoleteAnswers(answers = [], questionBankMap, soilReport = null) {
  let currentAnswers = [...answers];
  const removedQuestionIds = [];
  let changed = true;

  // Iterate until fixed point in case of chained dependencies
  while (changed) {
    changed = false;
    const answerMap = toAnswerMap(currentAnswers);
    const nextAnswers = [];

    for (const ans of currentAnswers) {
      const q = questionBankMap.get(ans.questionId);
      if (!q) {
        continue;
      }
      if (isQuestionEligible(q, answerMap, soilReport)) {
        nextAnswers.push(ans);
      } else {
        removedQuestionIds.push(ans.questionId);
        changed = true;
      }
    }

    currentAnswers = nextAnswers;
  }

  return {
    activeAnswers: currentAnswers,
    removedQuestionIds,
  };
}

export function detectCyclicDependencies(questions = []) {
  const adjacency = new Map();
  for (const q of questions) {
    const deps = (q.dependencies || []).map((d) => d.questionId);
    adjacency.set(q.id, deps);
  }

  const visiting = new Set();
  const visited = new Set();

  function hasCycle(nodeId) {
    if (visiting.has(nodeId)) return true;
    if (visited.has(nodeId)) return false;

    visiting.add(nodeId);
    for (const depId of adjacency.get(nodeId) || []) {
      if (hasCycle(depId)) return true;
    }
    visiting.delete(nodeId);
    visited.add(nodeId);
    return false;
  }

  for (const q of questions) {
    if (hasCycle(q.id)) {
      return true;
    }
  }
  return false;
}
