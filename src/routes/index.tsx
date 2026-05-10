import { createFileRoute, Link } from '@tanstack/react-router';
import { MarryBoxLogo } from '@/components/marrybox/Logo';
import { Icon } from '@/components/marrybox/Icon';
import {
  PrimaryButton,
  SecondaryButton,
  ImgPlaceholder,
} from '@/components/marrybox/primitives';
import { FauxQR } from '@/components/marrybox/FauxQR';
import { COUPLE } from '@/lib/marrybox-data';
import { cx } from '@/lib/cx';

export const Route = createFileRoute('/')({
  head: () => ({
    meta: [
      { title: 'MarryBox — Cada momento do casamento, eternizado' },
      {
        name: 'description',
        content:
          'Convidados escaneiam um QR Code, abrem a câmera nativa e cada foto vai direto para o Drive de vocês. Sem app, sem cadastro, sem limites.',
      },
      { property: 'og:title', content: 'MarryBox — Cada momento, eternizado' },
      {
        property: 'og:description',
        content: 'O álbum digital do seu casamento, no Drive de vocês para sempre.',
      },
    ],
  }),
  component: LandingPage,
});

function LandingPage() {
  return (
    <div className="min-h-screen bg-bone text-ink">
      {/* nav */}
      <header className="flex items-center justify-between px-14 py-6 border-b border-line">
        <MarryBoxLogo size={20} />
        <nav className="hidden md:flex gap-8 text-sm text-ink-2">
          <a>Como funciona</a>
          <a>Planos</a>
          <a>Para fotógrafos</a>
          <a>Histórias</a>
        </nav>
        <div className="flex items-center gap-3">
          <Link to="/login" className="text-sm text-ink-2">
            Entrar
          </Link>
          <Link to="/login">
            <PrimaryButton className="!h-[38px] !text-[13.5px] !px-[14px]">
              Criar evento
            </PrimaryButton>
          </Link>
        </div>
      </header>

      {/* hero */}
      <section className="px-14 pt-28 pb-20 grid lg:grid-cols-[1.1fr_0.9fr] gap-16 items-center">
        <div>
          <div className="eyebrow mb-6">Para casamentos · Mobile-first</div>
          <h1 className="display text-[64px] lg:text-[96px] leading-[0.95] m-0 tracking-tighter2">
            Cada olhar.
            <br />
            Cada gesto.
            <br />
            <em className="italic text-accent-ink">Eternizados.</em>
          </h1>
          <p className="text-[19px] text-ink-2 mt-7 max-w-[480px] leading-[1.5]">
            Seus convidados escaneiam um QR Code, abrem a câmera do próprio celular e cada
            foto vai direto para o Drive de vocês. Sem app. Sem cadastro. Sem limites.
          </p>
          <div className="flex gap-3 mt-10 flex-wrap">
            <Link to="/login">
              <PrimaryButton>Criar meu evento {Icon.arrowR(14)}</PrimaryButton>
            </Link>
            <SecondaryButton>Ver demonstração</SecondaryButton>
          </div>
          <div className="flex flex-wrap gap-7 mt-14 text-[13px] text-ink-2">
            <span className="inline-flex items-center gap-2">
              {Icon.check(14)} Câmera nativa em tela cheia
            </span>
            <span className="inline-flex items-center gap-2">
              {Icon.check(14)} Armazenamento no seu Drive
            </span>
            <span className="inline-flex items-center gap-2">
              {Icon.check(14)} Convidados ilimitados
            </span>
          </div>
        </div>
        <div className="relative h-[540px] hidden lg:block">
          <div className="absolute right-10 top-0 w-[280px] h-[540px] rounded-[36px] bg-ink p-2 shadow-lift">
            <div className="w-full h-full rounded-[28px] bg-bone overflow-hidden relative">
              <ImgPlaceholder
                label="Foto da festa"
                ratio="3/4"
                className="h-[60%] !rounded-none"
              />
              <div className="p-5">
                <div className="eyebrow">Galeria do evento</div>
                <div className="display text-[24px] mt-1.5">247 momentos</div>
                <div className="grid grid-cols-3 gap-1 mt-4">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <ImgPlaceholder key={i} ratio="1/1" className="!rounded-[4px]" />
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div className="absolute left-0 top-20 w-[220px] p-5 bg-surface border border-line rounded-[20px] shadow-lift">
            <div className="eyebrow">QR do evento</div>
            <div className="mt-3.5 flex justify-center">
              <FauxQR size={160} />
            </div>
            <div className="mt-3.5 text-center display text-[20px]">{COUPLE.short}</div>
            <div className="text-center text-[11px] text-ink-2 mt-0.5">
              {COUPLE.dateLong}
            </div>
          </div>
        </div>
      </section>

      {/* how */}
      <section className="px-14 py-20 bg-bone-2">
        <div className="eyebrow mb-4">Como funciona</div>
        <h2 className="display text-[40px] lg:text-[56px] m-0 max-w-[720px]">
          Três passos para nunca mais perder um momento.
        </h2>
        <div className="grid md:grid-cols-3 gap-8 mt-14">
          {[
            {
              n: '01',
              t: 'Conecte seu Drive',
              d: 'Em 30 segundos. As fotos chegam direto na pasta de vocês — para sempre.',
            },
            {
              n: '02',
              t: 'Imprima o QR Code',
              d: 'Em cartões, pulseiras ou no menu. Cada convidado escaneia uma vez.',
            },
            {
              n: '03',
              t: 'A festa acontece',
              d: 'A câmera nativa do celular abre em tela cheia. Foto, vídeo, upload. Pronto.',
            },
          ].map((s) => (
            <div key={s.n} className="border-t border-ink pt-5">
              <div className="font-mono text-[13px] text-ink-2">{s.n}</div>
              <div className="display text-[28px] mt-3">{s.t}</div>
              <p className="text-ink-2 text-[15px] mt-3 leading-[1.5]">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* diferencial */}
      <section className="px-14 py-24 grid lg:grid-cols-2 gap-20 items-center">
        <div>
          <div className="eyebrow mb-4">O diferencial</div>
          <h2 className="display text-[40px] lg:text-[52px] m-0 leading-[1.05]">
            Câmera <em className="italic">de verdade.</em>
            <br />
            Não uma simulação no browser.
          </h2>
          <p className="text-[17px] text-ink-2 mt-6 leading-[1.55]">
            Outras ferramentas te trancam numa câmera virtual com qualidade reduzida. O
            MarryBox abre o app de câmera nativo do celular — flash, zoom, modo retrato,
            vídeo 4K. Tudo o que aquele iPhone consegue fazer.
          </p>
          <div className="mt-8 border border-line rounded-[14px]">
            {[
              ['Resolução', 'Real do dispositivo (até 48MP)', 'Comprimida pelo browser'],
              ['Flash & zoom', 'Sim, nativos', 'Limitado'],
              ['Vídeo', 'Até 4K, gravação local', 'Comprimido em tempo real'],
              ['Storage', 'Drive de vocês — vitalício', '6 meses na plataforma'],
            ].map((r, i, arr) => (
              <div
                key={i}
                className={cx(
                  'grid grid-cols-[1fr_1.2fr_1fr] px-[18px] py-[14px] text-[13.5px] items-center',
                  i < arr.length - 1 && 'border-b border-line',
                )}
              >
                <div className="text-ink-2">{r[0]}</div>
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-accent-ink" />
                  {r[1]}
                </div>
                <div className="text-ink-3 text-[12.5px]">{r[2]}</div>
              </div>
            ))}
          </div>
        </div>
        <ImgPlaceholder
          label="Convidado em tela cheia · câmera nativa"
          ratio="3/4"
          className="!rounded-[24px]"
        />
      </section>

      {/* planos */}
      <section id="planos" className="px-14 pt-24 pb-16 text-center bg-bone">
        <div className="eyebrow mb-3.5">Planos</div>
        <h2 className="display text-[48px] lg:text-[72px] m-0 leading-none tracking-tighter2">
          Um único pagamento.
          <br />
          <em className="italic text-accent-ink">Memórias para sempre.</em>
        </h2>
        <p className="text-[17px] text-ink-2 mt-6 max-w-[540px] mx-auto">
          Sem mensalidade. Sem renovação. Vocês pagam uma vez e o álbum digital fica no
          Drive de vocês — para o resto da vida.
        </p>
      </section>

      <section className="px-14 pb-20 grid md:grid-cols-3 gap-4 bg-bone">
        {[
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
        ].map((p) => (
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
            <div
              className={cx('text-[13.5px] mt-1.5', p.popular ? 'text-bone/75' : 'text-ink-2')}
            >
              {p.sub}
            </div>
            <div className="mt-7 flex items-baseline gap-1.5">
              <span className="text-[14px]">R$</span>
              <span className="display text-[64px] leading-none">{p.price}</span>
            </div>
            <div className="text-[12px] opacity-60 mt-1">pagamento único</div>

            <Link to="/pricing" className="block">
              <button
                className={cx(
                  'mt-7 w-full h-[50px] rounded-full font-medium',
                  p.popular ? 'bg-bone text-ink' : 'bg-ink text-bone',
                )}
              >
                Escolher {p.name}
              </button>
            </Link>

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

      <footer className="px-14 py-10 flex justify-between items-center border-t border-line flex-wrap gap-4">
        <MarryBoxLogo size={16} />
        <div className="font-mono text-[11px] text-ink-3">
          © 2026 — Eternizando momentos, do jeito certo.
        </div>
      </footer>
    </div>
  );
}
