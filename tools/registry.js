// The decision. The model writes a request; runTool decides whether anything runs.
// runTool never throws: every problem becomes a result the model can read.
import { recentCommits } from './github.js'
import { RECENT_COMMITS_SCHEMA, validate } from './schema.js'

// name -> { schema (what the model sees), run(args, ctx) (what our code runs), sideEffect }
export const REGISTRY = {
  recent_commits: { schema: RECENT_COMMITS_SCHEMA, run: recentCommits, sideEffect: false },
}

// The `tools` array for the request.
export function toolSchemas(registry = REGISTRY) {
  return Object.values(registry).map((t) => t.schema)
}

export async function runTool(name, argsString, registry = REGISTRY, ctx = {}) {
  const tool = registry[name]
  if (!tool) {
    const names = Object.keys(registry)
    const known = names.length === 1 ? `the only tool is ${names[0]}` : `the tools are ${names.join(', ')}`
    return { error: `unknown tool '${name}'; ${known}` }
  }

  let args
  try {
    args = JSON.parse(argsString?.trim() ? argsString : '{}') // arguments always arrive as a string
  } catch (e) {
    return { error: `arguments were not valid JSON: ${e.message}` }
  }

  const problem = validate(name, tool.schema.function.parameters, args)
  if (problem) return { error: problem }

  if (tool.sideEffect) {
    return { error: `${name} needs the visitor's confirmation; nothing was done`, pending: { tool: name, arguments: args } }
  }

  try {
    return await tool.run(args, ctx)
  } catch (e) {
    return { error: `${name} failed: ${e.message}` }
  }
}
