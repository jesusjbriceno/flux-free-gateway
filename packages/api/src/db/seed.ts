import prisma from '../db.ts';
import { Role, Lang, ModelStatus } from '../generated/prisma/client.ts';

async function main() {
  const rootEmail = process.env.ROOT_EMAIL;

  if (!rootEmail) {
    console.error('ROOT_EMAIL environment variable is not set');
    process.exit(1);
  }

  // Determine root language
  const rootLangEnv = process.env.ROOT_LANG?.toUpperCase();
  const rootLang = Object.values(Lang).includes(rootLangEnv as Lang) 
    ? (rootLangEnv as Lang) 
    : Lang.ES;

  // Create Root User
  const rootUser = await prisma.user.upsert({
    where: { email: rootEmail },
    update: {},
    create: {
      email: rootEmail,
      name: 'Root Admin',
      role: Role.ROOT,
      lang_preference: rootLang,
    },
  });

  console.log('Root user created or already exists:', rootUser.email);

  // Create Initial Models
  const models = [
    {
      id: 'gpt-4o-mini',
      name: 'GPT-4o Mini',
      provider: 'openai',
      providerKey: 'sk-placeholder-change-me',
      status: ModelStatus.INACTIVE,
      priority: 10,
    },
    {
      id: 'claude-3-5-sonnet',
      name: 'Claude 3.5 Sonnet',
      provider: 'anthropic',
      providerKey: 'sk-placeholder-change-me',
      status: ModelStatus.INACTIVE,
      priority: 9,
    },
    {
      id: 'gemini-3-flash',
      name: 'Gemini 3 Flash',
      provider: 'google',
      providerKey: 'sk-placeholder-change-me',
      status: ModelStatus.INACTIVE,
      priority: 8,
    },
    {
      id: 'groq-llama-3',
      name: 'Groq Llama 3',
      provider: 'groq',
      providerKey: 'sk-placeholder-change-me',
      status: ModelStatus.INACTIVE,
      priority: 7,
    },
    {
      id: 'cerebras-llama-3',
      name: 'Cerebras Llama 3',
      provider: 'cerebras',
      providerKey: 'sk-placeholder-change-me',
      status: ModelStatus.INACTIVE,
      priority: 6,
    },
    {
      id: 'openrouter-default',
      name: 'OpenRouter Default',
      provider: 'openrouter',
      providerKey: 'sk-placeholder-change-me',
      status: ModelStatus.INACTIVE,
      priority: 5,
    }
  ];

  for (const model of models) {
    await prisma.aIModel.upsert({
      where: { id: model.id },
      update: {},
      create: model,
    });
  }

  console.log('Initial AI Models seeded as INACTIVE');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
