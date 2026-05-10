import { createFileRoute, Link } from '@tanstack/react-router';
import { MarryBoxLogo } from '@/components/marrybox/Logo';
import { Icon } from '@/components/marrybox/Icon';
import {
  PrimaryButton,
  SecondaryButton,
  TextField,
} from '@/components/marrybox/primitives';
import { COUPLE } from '@/lib/marrybox-data';
import { cx } from '@/lib/cx';

export const Route = createFileRoute('/pricing')({
  head: () => ({
    meta: [
      { title: 'Planos — MarryBox' },
      {
        name: 'description',
        content:
          'Pagamento único. Sem mensalidade. O álbum digital do casamento de vocês fica no Drive — para sempre.',
      },
      { property: 'og:title', content: 'Planos — MarryBox' },
      {
        property: 'og:description',
        content: 'Um único pagamento. Memórias para sempre.',
      },
    ],
  }),
  component: PricingPage,
});

function PricingPage() {
  const plans = [
    {
      name: 'Básico',
      price: 297,
      popular: false,
      sub: 'O essencial para o grande dia.',
      feats: [
        '1 evento',
        'QR Code exclusivo',
        'Câmera nativa em tela cheia',
        'Drive próprio do casal',
        'Galeria com download',
        'Suporte por email',
      ],
    },
    {
      name: 'Premium',
      price: 447,
      popular: true,
      sub: 'A experiência completa.',
      feats: [
        'Tudo do Básico',
        'Filtros antes do upload',
        'Recados dos convidados',
        'Slideshow para o telão',
        'Cartões em PDF prontos',
        'Suporte por WhatsApp',
      ],
    },
    {
      name: 'Bodas',
      price: 597,
      popular: false,
      sub: 'Memórias que voltam no tempo.',
      feats: [
        'Tudo do Premium',
        'Cápsula do tempo (1 ano)',
        'QR Code com logo do evento',
        'Galeria privada com senha',
        'Vídeo highlight automático',
        'Suporte prioritário',
      ],
    },
  ];
  return (
    <div className="min-h-screen bg-bone text-ink overflow-auto">
      <header className="px-14 py-6 flex items-center justify-between border-b border-line">
        <Link to="/">
          <MarryBoxLogo size={20} />
        </Link>
        <Link to="/">
          <SecondaryButton className="!h-[38px] !text-[13.5px] !px-[14px]">
            Voltar para a história
          </SecondaryButton>
        </Link>
      </header>

      <section className="px-14 pt-24 pb-16 text-center">
        <div className="eyebrow mb-3.5">Planos</div>
        <h1 className="display text-[48px] lg:text-[72px] m-0 leading-none tracking-tighter2">
          Um único pagamento.
          <br />
          <em className="italic text-accent-ink">Memórias para sempre.</em>
        </h1>
        <p className="text-[17px] text-ink-2 mt-6 max-w-[540px] mx-auto">
          Sem mensalidade. Sem renovação. Vocês pagam uma vez e o álbum digital fica no
          Drive de vocês — para o resto da vida.
        </p>
      </section>

      <section className="px-14 pb-20 grid md:grid-cols-3 gap-4">
        {plans.map((p) => (
          <div
            key={p.name}
            className={cx(
              'p-8 rounded-[24px] relative border',
              p.popular ? 'bg-ink text-bone border-ink' : 'bg-surface text-ink border-line',
            )}
          >
            {p.popular && (
              <span className="absolute top-4 right-4 bg-accent text-accent-ink px-2.5 py-1 rounded-full text-[11px] font-mono tracking-[0.12em]">
                ● MAIS ESCOLHIDO
              </span>
            )}
            <div className="display text-[32px]">{p.name}</div>
            <div className={cx('text-[13.5px] mt-1.5', p.popular ? 'text-bone/75' : 'text-ink-2')}>
              {p.sub}
            </div>
            <div className="mt-7 flex items-baseline gap-1.5">
              <span className="text-[14px]">R$</span>
              <span className="display text-[64px] leading-none">{p.price}</span>
            </div>
            <div className="text-[12px] opacity-60 mt-1">pagamento único</div>

            <button
              className={cx(
                'mt-7 w-full h-[50px] rounded-full font-medium',
                p.popular ? 'bg-bone text-ink' : 'bg-ink text-bone',
              )}
            >
              Escolher {p.name}
            </button>

            <div className={cx('h-px my-7', p.popular ? 'bg-bone/15' : 'bg-line')} />
            <ul className="list-none p-0 m-0 flex flex-col gap-3">
              {p.feats.map((f) => (
                <li key={f} className="flex gap-2.5 items-start text-[13.5px] leading-[1.4]">
                  <span
                    className={cx(
                      'flex-shrink-0 mt-0.5',
                      p.popular ? 'text-accent' : 'text-accent-ink',
                    )}
                  >
                    {Icon.check(13)}
                  </span>
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      {/* checkout */}
      <section className="px-14 pb-20">
        <div className="bg-surface border border-line rounded-[18px] p-8 grid lg:grid-cols-[1.4fr_1fr] gap-14">
          <div>
            <div className="eyebrow mb-3.5">Checkout</div>
            <h2 className="display text-[38px] m-0 leading-[1.1]">
              Premium · {COUPLE.short}
            </h2>
            <p className="text-[14px] text-ink-2 mt-2">
              {COUPLE.dateLong} · {COUPLE.city}
            </p>

            <div className="mt-7 flex flex-col gap-3.5">
              <TextField label="Email" defaultValue={COUPLE.email} />
              <TextField label="Cartão" defaultValue="•••• •••• •••• 4242" />
              <div className="grid grid-cols-2 gap-3">
                <TextField label="Validade" defaultValue="08 / 28" />
                <TextField label="CVC" defaultValue="•••" />
              </div>
            </div>
          </div>

          <div>
            <div className="p-6 bg-bone-2 rounded-[16px]">
              <div className="eyebrow mb-4">Resumo</div>
              {[
                ['Plano Premium', 'R$ 447,00'],
                ['Cápsula do tempo', '—'],
                ['Cartões impressos', '—'],
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="flex justify-between items-baseline py-1.5 text-[14px]"
                >
                  <span className="text-ink-2">{k}</span>
                  <span>{v}</span>
                </div>
              ))}
              <div className="border-t border-line my-3.5" />
              <div className="flex justify-between items-baseline py-1.5">
                <span className="font-medium text-[14px]">Total hoje</span>
                <span className="display text-[28px]">R$ 447</span>
              </div>
              <PrimaryButton block className="mt-6 !h-[52px]">
                Confirmar pagamento {Icon.arrowR(14)}
              </PrimaryButton>
              <p className="text-[11px] text-ink-3 mt-3 text-center">
                Pagamento único. Sem renovação.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
