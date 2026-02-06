import { 
  OpenAIProvider, 
  AnthropicProvider, 
  GeminiProvider, 
  GroqProvider, 
  CerebrasProvider, 
  OpenRouterProvider 
} from './src/strategies';

async function testProviders() {
  const providers = [
    new OpenAIProvider('fake-key'),
    new AnthropicProvider('fake-key'),
    new GeminiProvider('fake-key'),
    new GroqProvider('fake-key'),
    new CerebrasProvider('fake-key'),
    new OpenRouterProvider('fake-key')
  ];

  console.log('Testing provider initialization...');
  providers.forEach(p => {
    console.log(`- ${p.name} initialized (${p.provider})`);
  });

  console.log('\nVerification complete. (Functional tests require real API keys)');
}

testProviders().catch(console.error);
