# Sidehop for pi

Adds [Sidehop](https://sidehop.com/) to the [pi coding agent](https://pi.dev/): 40 open models with tool calling, such as DeepSeek, Kimi, GLM and Qwen, behind one API and paid per token. 14 of them are [uncensored](https://sidehop.com/uncensored-llm-api/), for security testing and research that standard models refuse.

## Install

```bash
pi install npm:@sidehop/pi-provider
```

Or straight from this repository:

```bash
pi install git:github.com/SidehopAI/pi-provider
```

Create a key at [sidehop.com/dashboard/settings/keys](https://sidehop.com/dashboard/settings/keys/). It's worth giving it a spend limit, because an agent can make a lot of requests on its own. Then set it:

```bash
export SIDEHOP_API_KEY=your-key
```

Or put it in `~/.pi/agent/auth.json`:

```json
{
  "sidehop": { "type": "api_key", "key": "your-key" }
}
```

## Choose a model

Run `/model` in pi and search for `sidehop`, or name one when you start:

```bash
pi --model sidehop/deepseek-v4.1-flash-1214
pi --model sidehop/kimi-k3.1-pro --thinking high
```

| Model | Good for |
| --- | --- |
| `sidehop/deepseek-v4.1-flash-1214` | The default: coding at a low price, 1M tokens of context, reads images |
| `sidehop/kimi-k3.1-pro` | Harder coding work |
| `sidehop/deepseek-v4.1-flash-1214-uncensored` | Uncensored, with tools and images |
| `sidehop/kimi-k3.1-pro-abliterated` | Uncensored, for harder work |

`pi --list-models sidehop` shows the rest. pi only offers the thinking levels that a model takes, and counts cost with Sidehop's prices, which it refreshes from the API. Compare the models at [sidehop.com/models](https://sidehop.com/models/) and the prices at [sidehop.com/pricing](https://sidehop.com/pricing/).

## Before you use an uncensored model

pi runs commands on your computer, and an uncensored model won't turn down a harmful instruction, including one hidden in a file or web page it reads. Run it in a container that holds only what the job needs.

## What is sent where

Your prompts, and the files and command output pi adds to them, go to Sidehop's API at `api.sidehop.com`. To use only companies that keep neither prompts nor answers, turn on [zero data retention](https://sidehop.com/docs/api/zero-data-retention/) for your key.

## Development

```bash
npm install
npm run typecheck && npm test
npm run update-models   # refresh models.json from the API
pi -e .                 # try it without installing
```

Maintained by Sidehop. Please report problems in the [issues](https://github.com/SidehopAI/pi-provider/issues).

## License

MIT
