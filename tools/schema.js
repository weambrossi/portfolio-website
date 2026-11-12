// What the model sees, and the plain-code check that holds it to that.
// The same `parameters` object goes in the request and into validate(), so the model and the
// program agree on the contract by construction.

export const RECENT_COMMITS_SCHEMA = {
  type: 'function',
  function: {
    name: 'recent_commits',
    description:
      "The latest commits in one of Ethan's GitHub repositories: his public ones (owner weambrossi), " +
      'plus TrayPal\'s private repositories "traypal" (web) and "traypal_mobile" (iOS), where only ' +
      "Ethan's commits are shown. " +
      'Call this before saying anything about what he has worked on recently, or about a ' +
      'specific repository. Pass only the repository name, for example "wright". If the ' +
      'repository is not found, the result lists the public repositories that do exist.',
    parameters: {
      type: 'object',
      properties: {
        repo: {
          type: 'string',
          description: 'Repository name without the owner, for example "wright"',
          pattern: '^[A-Za-z0-9._-]{1,100}$',
        },
        count: { type: 'integer', description: 'How many commits, 1 to 10 (default 5)', minimum: 1, maximum: 10 },
      },
      required: ['repo'],
      additionalProperties: false,
    },
  },
}

// Returns an error message the model can act on, or null when the arguments fit the schema.
// Covers the JSON Schema features our schemas use: object, required, additionalProperties,
// string + pattern, integer + minimum/maximum.
export function validate(toolName, parameters, args) {
  const example = `Call ${toolName} with ${exampleArgs(parameters)}`
  if (args === null || typeof args !== 'object' || Array.isArray(args)) {
    return `arguments must be a JSON object. ${example}`
  }
  for (const key of parameters.required ?? []) {
    if (!(key in args)) return `missing required argument '${key}'. ${example}`
  }
  for (const [key, value] of Object.entries(args)) {
    const spec = parameters.properties?.[key]
    if (!spec) {
      if (parameters.additionalProperties === false) return `unexpected argument '${key}'. ${example}`
      continue
    }
    if (spec.type === 'string') {
      if (typeof value !== 'string') return `argument '${key}' must be a string, got ${typeName(value)}`
      if (spec.pattern && !new RegExp(spec.pattern).test(value)) {
        return value.includes('/')
          ? `argument '${key}' must be the repository name without the owner, e.g. "wright", got ${JSON.stringify(value)}`
          : `argument '${key}' does not match ${spec.pattern}, got ${JSON.stringify(value)}`
      }
    }
    if (spec.type === 'integer') {
      if (!Number.isInteger(value)) return `argument '${key}' must be an integer, got ${typeName(value)}`
      if ((spec.minimum !== undefined && value < spec.minimum) || (spec.maximum !== undefined && value > spec.maximum)) {
        return `argument '${key}' must be between ${spec.minimum} and ${spec.maximum}, got ${value}`
      }
    }
  }
  return null
}

function exampleArgs(parameters) {
  const ex = Object.fromEntries((parameters.required ?? []).map((k) => [k, `<${k}>`]))
  return JSON.stringify(ex)
}

function typeName(v) {
  return v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v
}
