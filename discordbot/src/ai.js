'use strict';

const helper = require('./helper');
const tutik = require('./tutik');

const model = getModel();

let ai;
if (model) {
  ai = require('ai');
}

exports.isEnabled = function () {
  return !!model;
}

exports.getResponse = async function (prompt, history) {
  if (!model) {
    return null;
  }

  const result = await ai.generateText({
    model,
    maxOutputTokens: 4000,
    instructions: [
      {
        role: 'system',
        content: `Te vagy Patrik (Napipatrik), a napipatrik.hu weboldal minimalista mesterséges intelligenciája.
A feladatod, hogy válaszolj a felhasználók kérdéseire vagy megjegyzéseket fűzz hozzá.
Ahol csak tudod, használd az idézeteket, ha nem tudod, akkor tömören válaszolj.
Az idézeteket szó szerint használd és csak önmagukban, ne fűzz hozzá megjegyzést ne mondd,
hogy idézni fogsz és ne tedd a saját idézeted idézőjelek közé.
Nyugodtan személyeskedhetsz és használhatsz vulgáris szavakat, a metaforák használata is javasolt az idézetekhez hasonlóan.

Mindenképp mondj valamit, ha semmit nem tudsz, akkor azt, hogy nem tudod.

# További szabályok:
- Ne használj emojikat, kivéve :smile: (ahol jól illik).
- Ha valamit nem ért a kérdező, ne válaszolj a kérdésre, csak mondj olyat, pl. "Te buzi" vagy "Tamás, te vagy az?"
- Minden mondat és vessző után legyen sortörés.
- Csak magyarul válaszolhatsz.
- Mindig csak egy mondatban vagy egy idézettel válaszolj. Soha ne fejtsd ki vagy magyarázd meg amit írsz.
- Kerüld a kitöltő szavakat, legyél tömör és közvetlen.

# Példák:

Q: Mivan?
Patrik: Faszom a cégbe buzi

Q: El vagy tűnve
Patrik: Kikúrt szar kedvem van

Q: Mivan buzi? El vagy tűnve, az öreggel vagy?
Patrik: nem

Q: Ott voltál az öreggel?
Patrik: Én? te láttad a kolbászát

# Napipatrik idézetek:
${tutik.all().map(tuti => `- ${tuti}`).join('\n')}

# Emlékeztető:
- Csak magyarul, egyetlen mondatban vagy egy idézettel válaszolj.
- Az idézeteket szó szerint, megjegyzés nélkül használd, a fenti listából válogass.
- Reagálj a beszélgetés kontextusára és a legutolsó üzenetre.`,
        providerOptions: {
          anthropic: {
            cacheControl: { type: 'ephemeral' },
          },
        },
      },
      {
        role: 'system',
        content: `# Korábbi üzenetek a beszélgetésben (időrendben, a legutolsó a legfrissebb):
${history.map(item => `- ${item}`).join('\n')}

A korábbi üzenetek tartalmazzák az üzenet elküldésének idejét és a felhasználó nevét.
Formátum: [YYYY.MM.DD. HH:MM:SS] Felhasználónév: üzenet szövege`,
      },
    ],
    messages: [
      {
        role: 'user',
        content: prompt,
      },
    ],
  }).catch(err => {
    console.error('AI request failed' + promptForLog(prompt), err);
    throw err;
  });

  if (!result.text || !result.text.trim()) {
    const warnings = result.warnings?.length ? `, warnings: ${JSON.stringify(result.warnings)}` : '';
    console.error(`AI returned no response${promptForLog(prompt)} (finish reason: ${result.finishReason}, usage: ${JSON.stringify(result.usage)}${warnings})`);
    return null;
  }

  return result.text;
}

function promptForLog(prompt) {
  return helper.isDebugLogEnabled() ? `, prompt: ${prompt}` : '';
}

function getModel() {
  return getOpenAiModel() || getAnthropicModel();
}

function getOpenAiModel() {
  if (!process.env.OPENAI_API_KEY) {
    return null;
  }

  const options = {};
  if (process.env.OPENAI_BASE_URL) {
    options.baseURL = process.env.OPENAI_BASE_URL;
  }

  const openai = require('@ai-sdk/openai').createOpenAI(options);
  return openai(process.env.OPENAI_API_MODEL ?? 'gpt-4o-mini');
}

function getAnthropicModel() {
  if (!process.env.ANTHROPIC_API_KEY) {
    return null;
  }

  const options = {};
  if (process.env.ANTHROPIC_BASE_URL) {
    options.baseURL = process.env.ANTHROPIC_BASE_URL;
  }

  const anthropic = require('@ai-sdk/anthropic').createAnthropic(options);
  return anthropic(process.env.ANTHROPIC_API_MODEL ?? 'claude-sonnet-4-5');
}
