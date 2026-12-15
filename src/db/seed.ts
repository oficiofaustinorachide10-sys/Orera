import { count } from 'drizzle-orm';
import { db } from './index.ts';
import {
  activities,
  announcements,
  courses,
  documents,
  events,
  gallery,
  news,
  organizationSettings,
  partners,
  projects,
} from './schema.ts';

let seedPromise: Promise<void> | null = null;

async function runSeed(): Promise<void> {
  try {
    const [{ value: settingsCount }] = await db
      .select({ value: count() })
      .from(organizationSettings);

    if (settingsCount === 0) {
      await db.insert(organizationSettings).values({
        key: 'default',
        name: 'Associação Rede de Raparigas em Acção',
        acronym: 'ORERA',
        tagline:
          'Proteção, dignidade, liderança e acção comunitária para raparigas e jovens mulheres.',
        history:
          'A Associação Rede de Raparigas em Acção (ORERA) nasceu da mobilização solidária de raparigas, jovens lideranças e ativistas comunitárias comprometidas com a proteção contra a violência, o acesso à educação e a participação cívica. (Texto institucional editável pela administração)',
        whoWeAre:
          'Somos uma associação dedicada ao empoderamento, acolhimento e defesa dos direitos das raparigas e mulheres jovens, atuando em rede com escolas, comunidades, voluntárias e organizações parceiras.',
        mission:
          'Promover a proteção integral, o apoio rápido às vítimas de violência, a educação e a liderança comunitária das raparigas para que vivam com segurança, autonomia e dignidade.',
        vision:
          'Uma sociedade justa, segura e inclusiva onde cada rapariga exerce plenamente os seus direitos, livre de violência e com oportunidades reais de liderança.',
        valuesText:
          'Confidencialidade e Acolhimento · Dignidade Humana · Sororidade e Inclusão · Transparência Institucional · Liderança Juvenil · Tolerância Zero à Violência',
        objectives:
          '1. Prestar resposta rápida, escuta segura e encaminhamento em situações de violência baseada no género.\n2. Fortalecer a permanência escolar, a literacia digital e a formação profissional de raparigas.\n3. Capacitar coordenadoras comunitárias, voluntárias e parceiros locais na prevenção e proteção.',
        orgStructure:
          'Assembleia Geral · Direção Executiva · Conselho Fiscal · Coordenação de Proteção e Apoio · Coordenação de Projetos e Formação · Rede de Voluntárias e Núcleos Comunitários. (Estrutura editável pela administração)',
        leadershipJson: [
          {
            name: 'Coordenação Executiva (A confirmar pela administração)',
            role: 'Direção Executiva',
            bio: 'Responsável pela representação institucional e alinhamento estratégico da ORERA.',
            isDemo: true,
          },
          {
            name: 'Coordenação de Proteção Social (A confirmar pela administração)',
            role: 'Equipa de Acolhimento e Resposta SOS',
            bio: 'Coordena o atendimento confidencial às denúncias e encaminhamento jurídico e psicossocial.',
            isDemo: true,
          },
          {
            name: 'Coordenação de Formação e Projetos (A confirmar pela administração)',
            role: 'Programas e Capacitação',
            bio: 'Gere os ciclos de formação, mentoria comunitária e parcerias institucionais.',
            isDemo: true,
          },
        ],
        email: 'associacaoorera.org@gmail.com',
        phone: 'A confirmar pela administração',
        emergencyPhone: 'Linha de Apoio Rápido (em configuração pela administração)',
        address: 'Sede Institucional ORERA (Endereço a confirmar pela administração)',
        socialLinksJson: {
          facebook: '',
          instagram: '',
          linkedin: '',
        },
        footerNote:
          'Associação Rede de Raparigas em Acção (ORERA). Canal confidencial de apoio ativo 24h via pedido de socorro na plataforma.',
      });
    }

    const [{ value: partnerCount }] = await db.select({ value: count() }).from(partners);
    let demoPartnerId: number | null = null;
    if (partnerCount === 0) {
      const insertedPartners = await db
        .insert(partners)
        .values([
          {
            organizationName: 'Rede Comunitária de Apoio Jurídico (Demonstração)',
            sector: 'Direitos Humanos e Proteção Legal',
            description:
              'Registo de demonstração: organização colaboradora para demonstração do diretório de parceiros aprovados e projetos conjuntos.',
            website: 'https://orera.exemplo.org',
            contactEmail: 'parceiro.demo@exemplo.org',
            status: 'aprovado',
            approvedAt: new Date(),
            isDemo: true,
          },
          {
            organizationName: 'Centro Educativo Horizonte (Demonstração)',
            sector: 'Educação e Capacitação Juvenil',
            description:
              'Registo de demonstração: parceiro de espaços seguros para oficinas de liderança feminina e alfabetização digital.',
            website: 'https://horizonte.exemplo.org',
            contactEmail: 'educacao.demo@exemplo.org',
            status: 'aprovado',
            approvedAt: new Date(),
            isDemo: true,
          },
        ])
        .returning();
      demoPartnerId = insertedPartners[0]?.id ?? null;
    }

    const [{ value: projectCount }] = await db.select({ value: count() }).from(projects);
    let firstProjectId: number | null = null;
    if (projectCount === 0) {
      const insertedProjects = await db
        .insert(projects)
        .values([
          {
            title: 'Linha Segura & Acolhimento Comunitário (Demonstração)',
            slug: 'linha-segura-acolhimento-demo',
            category: 'Proteção e Acolhimento',
            description:
              'Registo de demonstração: iniciativa dedicada ao atendimento rápido, escuta empática e encaminhamento seguro de raparigas em risco ou vítimas de violência.',
            objectives:
              'Reduzir o tempo de resposta a pedidos de socorro e assegurar acompanhamento psicossocial e legal confidencial.',
            location: 'Núcleos Comunitários (Demonstração)',
            targetAudience: 'Raparigas adolescentes e jovens mulheres em situação de vulnerabilidade',
            responsibleName: 'Equipa de Proteção ORERA',
            teamSummary: 'Coordenadoras sociais, psicólogas voluntárias e pontos focais comunitários',
            status: 'Em execução',
            startDate: '2026-01-15',
            endDate: '2026-12-30',
            indicators: 'Tempo médio de primeiro contacto telefónico; casos encaminhados com sucesso.',
            results: 'Canal digital de pedido de socorro operacional sem necessidade de cadastro.',
            imageUrl: '/src/assets/images/project_protection_support_1797338956726.jpg',
            partnerId: demoPartnerId,
            isDemo: true,
          },
          {
            title: 'Academia de Liderança e Literacia Digital (Demonstração)',
            slug: 'academia-lideranca-digital-demo',
            category: 'Educação e Liderança',
            description:
              'Registo de demonstração: programa formativo de mentoria escolar, oratória cívica e competências digitais para raparigas.',
            objectives:
              'Fortalecer a autonomia educativa e a participação ativa de jovens mulheres em espaços de decisão.',
            location: 'Escolas Secundárias Parceiras (Demonstração)',
            targetAudience: 'Estudantes entre 14 e 24 anos',
            responsibleName: 'Coordenação de Formação ORERA',
            teamSummary: 'Formadoras certificadas e mentoras pares',
            status: 'Em execução',
            startDate: '2026-02-01',
            endDate: '2026-11-20',
            indicators: 'Número de concluintes com certificado digital emitido.',
            results: 'Módulos práticos estruturados na área privada de membros.',
            imageUrl: '/src/assets/images/project_education_girls_1797338954458.jpg',
            partnerId: demoPartnerId,
            isDemo: true,
          },
          {
            title: 'Fórum Comunitário Vozes em Acção (Demonstração)',
            slug: 'forum-comunitario-vozes-demo',
            category: 'Advocacia e Mobilização',
            description:
              'Registo de demonstração: ciclo de diálogos comunitários envolvendo famílias, lideranças locais e jovens na prevenção de casamentos prematuros e violência.',
            objectives:
              'Sensibilizar comunidades e construir redes locais de proteção preventiva.',
            location: 'Bairros e Distritos Piloto (Demonstração)',
            targetAudience: 'Comunidade em geral, famílias, lideranças locais',
            responsibleName: 'Rede de Voluntárias ORERA',
            status: 'Concluído',
            startDate: '2025-06-01',
            endDate: '2025-12-10',
            indicators: 'Sessões comunitárias realizadas e acordos locais de proteção.',
            results: 'Relatório de impacto comunitário disponível para consulta.',
            imageUrl: '/src/assets/images/news_leadership_forum_1797338957356.jpg',
            isDemo: true,
          },
        ])
        .returning();
      firstProjectId = insertedProjects[0]?.id ?? null;
    }

    const [{ value: actCount }] = await db.select({ value: count() }).from(activities);
    if (actCount === 0) {
      await db.insert(activities).values([
        {
          projectId: firstProjectId,
          title: 'Roda de Escuta Segura e Orientação Jurídica (Demonstração)',
          description:
            'Sessão presencial de esclarecimento sobre direitos de proteção e canais confidenciais de denúncia.',
          activityDate: '2026-11-28',
          location: 'Centro Comunitário (Demonstração)',
          participantsCount: 34,
          status: 'Realizada',
          isDemo: true,
        },
        {
          projectId: firstProjectId,
          title: 'Oficina de Segurança Digital e Prevenção ao Assédio (Demonstração)',
          description:
            'Capacitação prática para jovens sobre proteção de dados pessoais e resposta a violência online.',
          activityDate: '2026-12-05',
          location: 'Sala de Formação ORERA (Demonstração)',
          participantsCount: 28,
          status: 'Realizada',
          isDemo: true,
        },
      ]);
    }

    const [{ value: newsCount }] = await db.select({ value: count() }).from(news);
    if (newsCount === 0) {
      await db.insert(news).values([
        {
          title: 'ORERA Lança Plataforma Digital Integrada e Canal de Socorro Imediato (Demonstração)',
          slug: 'orera-lanca-plataforma-digital-demo',
          category: 'Institucional',
          excerpt:
            'Conteúdo ilustrativo de demonstração: novo ecossistema reúne pedidos de socorro sem registo prévio, gestão de membros, cartão digital e área de parceiros.',
          content:
            'Este artigo demonstra o módulo de notícias do portal público da ORERA.\n\nA nova plataforma digital foi concebida para colocar a proteção contra a violência em primeiro lugar, oferecendo um canal de pedido de socorro imediato onde qualquer pessoa pode descrever a sua situação e deixar um número de contacto telefónico sem precisar de criar conta.\n\nAlém do portal público, membros aprovadas passam a dispor de cartão digital com código QR de verificação e acesso a cursos e documentos institucionais. A administração pode editar, publicar ou remover qualquer notícia diretamente pelo painel administrativo.',
          coverImage: '/src/assets/images/hero_orera_community_1797338954566.jpg',
          authorName: 'Redação Institucional ORERA (Demo)',
          publishedAt: '2026-12-10',
          status: 'Publicado',
          isDemo: true,
        },
        {
          title: 'Seminário Juvenil de Liderança e Prevenção Comunitária (Demonstração)',
          slug: 'seminario-juvenil-lideranca-demo',
          category: 'Mobilização',
          excerpt:
            'Conteúdo ilustrativo de demonstração: jovens lideranças reúnem-se para partilhar estratégias locais de prevenção à violência e permanência escolar.',
          content:
            'Este registo exemplifica a publicação de reportagens e comunicados de atividades.\n\nDurante o encontro, foram debatidos mecanismos comunitários de alerta precoce, redes de mentoria escolar e formas de articulação com parceiros locais para apoiar raparigas em situação de risco.',
          coverImage: '/src/assets/images/news_leadership_forum_1797338957356.jpg',
          authorName: 'Coordenação de Comunicação (Demo)',
          publishedAt: '2026-12-02',
          status: 'Publicado',
          isDemo: true,
        },
      ]);
    }

    const [{ value: eventCount }] = await db.select({ value: count() }).from(events);
    if (eventCount === 0) {
      await db.insert(events).values([
        {
          title: 'Encontro Aberto de Acolhimento e Direitos das Raparigas (Demonstração)',
          description:
            'Evento demonstrativo com inscrição online ativa, confirmação automática e controlo de lotação.',
          category: 'Mobilização Comunitária',
          eventDate: '2027-01-22',
          eventTime: '09:30',
          location: 'Auditório Comunitário (Demonstração)',
          maxParticipants: 60,
          status: 'Publicado',
          imageUrl: '/src/assets/images/news_leadership_forum_1797338957356.jpg',
          isDemo: true,
        },
        {
          title: 'Formação Inicial de Voluntárias de Escuta Segura (Demonstração)',
          description:
            'Sessão prática sobre protocolos de acolhimento humanizado, confidencialidade e proteção de menores.',
          category: 'Formação',
          eventDate: '2027-02-06',
          eventTime: '14:00',
          location: 'Centro ORERA / Online (Demonstração)',
          maxParticipants: 35,
          status: 'Publicado',
          imageUrl: '/src/assets/images/project_protection_support_1797338956726.jpg',
          isDemo: true,
        },
      ]);
    }

    const [{ value: courseCount }] = await db.select({ value: count() }).from(courses);
    if (courseCount === 0) {
      await db.insert(courses).values([
        {
          title: 'Protocolo de Acolhimento e Proteção Contra Violência (Demonstração)',
          description:
            'Curso de capacitação interna para membros e voluntárias sobre primeira escuta, segurança e encaminhamento ético.',
          instructorName: 'Coordenação de Proteção ORERA',
          durationHours: 6,
          category: 'Proteção Social',
          modulesJson: [
            {
              id: 'm1',
              title: 'Princípios de Escuta Sem Julgamento e Sigilo',
              duration: '2h',
              summary: 'Fundamentos do acolhimento humanizado e proteção da identidade da vítima.',
            },
            {
              id: 'm2',
              title: 'Avaliação de Risco Imediato e Contacto Telefónico Seguro',
              duration: '2h',
              summary: 'Como responder a pedidos de socorro garantindo a segurança física da denunciante.',
            },
            {
              id: 'm3',
              title: 'Encaminhamento Jurídico, Saúde e Proteção de Menores',
              duration: '2h',
              summary: 'Fluxos com instituições públicas, consentimento e registo seguro.',
            },
          ],
          status: 'Ativo',
          isDemo: true,
        },
        {
          title: 'Liderança Jovem e Gestão de Projetos Comunitários (Demonstração)',
          description:
            'Capacitação prática para coordenadoras e membros na conceção, monitoria e relato de iniciativas sociais.',
          instructorName: 'Equipa de Programas ORERA',
          durationHours: 8,
          category: 'Liderança e Gestão',
          modulesJson: [
            {
              id: 'l1',
              title: 'Diagnóstico Participativo na Comunidade',
              duration: '2h 30m',
              summary: 'Identificação de necessidades reais com raparigas e famílias locais.',
            },
            {
              id: 'l2',
              title: 'Objetivos, Indicadores e Execução Ética',
              duration: '3h',
              summary: 'Definição de metas mensuráveis e cronogramas realistas.',
            },
            {
              id: 'l3',
              title: 'Prestação de Contas e Relatórios a Parceiros',
              duration: '2h 30m',
              summary: 'Documentação de resultados com transparência e rigor.',
            },
          ],
          status: 'Ativo',
          isDemo: true,
        },
      ]);
    }

    const [{ value: galleryCount }] = await db.select({ value: count() }).from(gallery);
    if (galleryCount === 0) {
      await db.insert(gallery).values([
        {
          title: 'Sessão de Trabalho Colaborativo de Jovens (Demonstração)',
          album: 'Vida Associativa',
          category: 'Liderança',
          mediaType: 'image',
          mediaUrl: '/src/assets/images/hero_orera_community_1797338954566.jpg',
          caption: 'Imagem ilustrativa de demonstração com autorização de uso.',
          hasConsent: true,
          isDemo: true,
        },
        {
          title: 'Mentoria Escolar e Competências Digitais (Demonstração)',
          album: 'Educação',
          category: 'Formação',
          mediaType: 'image',
          mediaUrl: '/src/assets/images/project_education_girls_1797338954458.jpg',
          caption: 'Imagem ilustrativa de demonstração com consentimento verificado.',
          hasConsent: true,
          isDemo: true,
        },
        {
          title: 'Atendimento e Escuta Confidencial (Demonstração)',
          album: 'Proteção',
          category: 'Acolhimento',
          mediaType: 'image',
          mediaUrl: '/src/assets/images/project_protection_support_1797338956726.jpg',
          caption: 'Ambiente seguro para aconselhamento e apoio psicossocial (demonstração).',
          hasConsent: true,
          isDemo: true,
        },
        {
          title: 'Fórum Cívico da Juventude (Demonstração)',
          album: 'Eventos',
          category: 'Advocacia',
          mediaType: 'image',
          mediaUrl: '/src/assets/images/news_leadership_forum_1797338957356.jpg',
          caption: 'Intervenção comunitária sobre igualdade e participação cívica (demonstração).',
          hasConsent: true,
          isDemo: true,
        },
      ]);
    }

    const [{ value: docCount }] = await db.select({ value: count() }).from(documents);
    if (docCount === 0) {
      await db.insert(documents).values([
        {
          title: 'Política de Proteção, Confidencialidade e Salvaguarda de Menores (Modelo Base)',
          category: 'Política',
          description:
            'Diretrizes obrigatórias de sigilo no tratamento de pedidos de socorro, proteção de menores e consentimento fotográfico.',
          visibility: 'publico',
          contentSummary:
            'Estabelece acesso restrito a denúncias, consentimento obrigatório para imagens e proteção de dados pessoais de menores.',
          isDemo: true,
        },
        {
          title: 'Manual da Membro e Código de Conduta ORERA (Demonstração)',
          category: 'Manual',
          description:
            'Guia prático para novas membras e voluntárias aprovadas sobre direitos, deveres e utilização do cartão digital.',
          visibility: 'membros',
          contentSummary:
            'Disponível na área privada de membros aprovados para consulta e descarga.',
          isDemo: true,
        },
        {
          title: 'Termos de Referência para Parcerias Institucionais (Demonstração)',
          category: 'Formulário',
          description:
            'Documento orientador para organizações parceiras interessadas em co-executar projetos com a ORERA.',
          visibility: 'parceiros',
          contentSummary:
            'Critérios de alinhamento ético, transparência e reporte conjunto.',
          isDemo: true,
        },
      ]);
    }

    const [{ value: annCount }] = await db.select({ value: count() }).from(announcements);
    if (annCount === 0) {
      await db.insert(announcements).values([
        {
          title: 'Canal de Pedidos de Socorro Activo na Plataforma',
          content:
            'Lembramos a todas as equipas e membras que o botão de Pedido de Socorro está visível em todo o portal para resposta imediata a situações de violência, sem necessidade de registo.',
          audience: 'todos',
          priority: 'alta',
        },
      ]);
    }
  } catch (error) {
    seedPromise = null;
    console.error('Error during lazy database seed:', error);
    throw error;
  }
}

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed();
  }
  await seedPromise;
}
