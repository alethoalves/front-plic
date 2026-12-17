"use client";

import Link from "next/link";
import styles from "./publicacoes.module.scss";
import {
  RiDownloadLine,
  RiEyeLine,
  RiGroupLine,
  RiSearchLine,
} from "@remixicon/react";
import NoData from "@/components/NoData";
import { EventoNav } from "./EventoNav";
import { useEffect, useState } from "react";
import { Checkbox } from "primereact/checkbox";
import { InputText } from "primereact/inputtext";
import {
  getAnaisPublicos,
  getFiltros,
  getPublicacoes,
} from "@/app/api/client/eventos";
import { formatarData, formatarHora } from "@/lib/formatarDatas";
import { getInstituicaoSigla } from "@/lib/instituicaoDisplay";

export const Publicacoes = ({ eventoRoot, evento, programacao, params }) => {
  const [filtros, setFiltros] = useState(null);
  const [selectedAreas, setSelectedAreas] = useState([]);
  const [selectedSubsessoes, setSelectedSubsessoes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [publicacoes, setPublicacoes] = useState([]);
  const [filteredPublicacoes, setFilteredPublicacoes] = useState([]);
  const [loadingPublicacoes, setLoadingPublicacoes] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [anais, setAnais] = useState(null);

  // Os anais são opcionais: se falhar ou não existir, a página segue sem o bloco.
  useEffect(() => {
    getAnaisPublicos(evento.slug)
      .then((dados) => setAnais(dados?.disponivel ? dados : null))
      .catch(() => setAnais(null));
  }, [evento.slug]);

  useEffect(() => {
    const carregarDados = async () => {
      try {
        // Carrega filtros e publicações em paralelo
        const [dadosFiltros, dadosPublicacoes] = await Promise.all([
          getFiltros(evento.slug),
          getPublicacoes(evento.slug),
        ]);

        setFiltros(dadosFiltros);
        setPublicacoes(dadosPublicacoes);
        setFilteredPublicacoes(dadosPublicacoes);
        setLoading(false);
        setLoadingPublicacoes(false);
      } catch (error) {
        console.error("Erro ao carregar dados:", error);
        setLoading(false);
        setLoadingPublicacoes(false);
      }
    };

    carregarDados();
  }, [evento.slug]);

  // Função para filtrar as publicações com base nos critérios selecionados
  useEffect(() => {
    const filtrarPublicacoes = () => {
      let resultados = [...publicacoes];

      // Filtro por termo de busca (nome do autor/orientador ou título)
      if (searchTerm) {
        const termo = searchTerm.toLowerCase();
        resultados = resultados.filter((publicacao) => {
          const tituloMatch = publicacao.Resumo?.titulo
            .toLowerCase()
            .includes(termo);
          const participantesMatch = publicacao.Resumo.participacoes.some(
            (participacao) =>
              participacao.user.nome.toLowerCase().includes(termo)
          );
          return tituloMatch || participantesMatch;
        });
      }

      // Filtro por áreas selecionadas
      if (selectedAreas.length > 0) {
        resultados = resultados.filter((publicacao) =>
          selectedAreas.includes(publicacao.Resumo?.area?.id)
        );
      }

      // Filtro por subsessões selecionadas
      if (selectedSubsessoes.length > 0) {
        resultados = resultados.filter((publicacao) =>
          selectedSubsessoes.includes(publicacao.subsessao.id)
        );
      }

      setFilteredPublicacoes(resultados);
    };

    filtrarPublicacoes();
  }, [searchTerm, selectedAreas, selectedSubsessoes, publicacoes]);

  const handleGrandeAreaSelect = (grandeAreaId) => {
    const grandeArea = filtros.grandesAreas.find(
      (ga) => ga.id === grandeAreaId
    );
    const areaIds = grandeArea.areas.map((area) => area.id);

    const todasSelecionadas = areaIds.every((id) => selectedAreas.includes(id));

    if (todasSelecionadas) {
      setSelectedAreas((prev) => prev.filter((id) => !areaIds.includes(id)));
    } else {
      setSelectedAreas((prev) => [
        ...prev.filter((id) => !areaIds.includes(id)),
        ...areaIds,
      ]);
    }
  };

  const handleAreaSelect = (areaId) => {
    setSelectedAreas((prev) =>
      prev.includes(areaId)
        ? prev.filter((id) => id !== areaId)
        : [...prev, areaId]
    );
  };

  const handleSessaoSelect = (sessaoId) => {
    const sessao = filtros.sessoes.find((s) => s.id === sessaoId);
    const subsessaoIds = sessao.subsessoes.map((s) => s.id);

    const todasSelecionadas = subsessaoIds.every((id) =>
      selectedSubsessoes.includes(id)
    );

    if (todasSelecionadas) {
      setSelectedSubsessoes((prev) =>
        prev.filter((id) => !subsessaoIds.includes(id))
      );
    } else {
      setSelectedSubsessoes((prev) => [
        ...prev.filter((id) => !subsessaoIds.includes(id)),
        ...subsessaoIds,
      ]);
    }
  };

  const handleSubsessaoSelect = (subsessaoId) => {
    setSelectedSubsessoes((prev) =>
      prev.includes(subsessaoId)
        ? prev.filter((id) => id !== subsessaoId)
        : [...prev, subsessaoId]
    );
  };

  const isGrandeAreaCompleta = (grandeAreaId) => {
    const grandeArea = filtros.grandesAreas.find(
      (ga) => ga.id === grandeAreaId
    );
    return grandeArea.areas.every((area) => selectedAreas.includes(area.id));
  };

  const isSessaoCompleta = (sessaoId) => {
    const sessao = filtros.sessoes.find((s) => s.id === sessaoId);
    return sessao.subsessoes.every((subsessao) =>
      selectedSubsessoes.includes(subsessao.id)
    );
  };

  if (loading || loadingPublicacoes) return <div>Carregando...</div>;
  if (!filtros) return <div>Não foi possível carregar os filtros</div>;

  return (
    <main className={styles.eventoSpread}>
      <nav className={styles.eventoIndex}>
        <EventoNav params={params} evento={evento} eventoRoot={eventoRoot} />

        <div className={styles.eventoCard}>
          <span className={styles.eventoIndexLabel}>Áreas de conhecimento</span>
          <div className={styles.filtroContent}>
            {filtros.grandesAreas.map((grandeArea) => (
              <div key={grandeArea.id} className={styles.grandeAreaItem}>
                <div
                  className={styles.grandeAreaHeader}
                  onClick={() => handleGrandeAreaSelect(grandeArea.id)}
                >
                  <Checkbox
                    checked={isGrandeAreaCompleta(grandeArea.id)}
                    onChange={() => handleGrandeAreaSelect(grandeArea.id)}
                  />
                  <span>{grandeArea.grandeArea}</span>
                </div>
                <div className={styles.areasList}>
                  {grandeArea.areas.map((area) => (
                    <div key={area.id} className={styles.areaItem}>
                      <Checkbox
                        inputId={`area-${area.id}`}
                        checked={selectedAreas.includes(area.id)}
                        onChange={() => handleAreaSelect(area.id)}
                      />
                      <label htmlFor={`area-${area.id}`}>{area.area}</label>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <span className={`${styles.eventoIndexLabel} mt-3`}>Sessões</span>
          <div className={styles.filtroContent}>
            {filtros.sessoes.map((sessao) => (
              <div key={sessao.id} className={styles.sessaoItem}>
                <div
                  className={styles.sessaoHeader}
                  onClick={() => handleSessaoSelect(sessao.id)}
                >
                  <Checkbox
                    checked={isSessaoCompleta(sessao.id)}
                    onChange={() => handleSessaoSelect(sessao.id)}
                  />
                  <span>{sessao.titulo}</span>
                </div>
                <div className={styles.subsessoesList}>
                  {sessao.subsessoes.map((subsessao) => (
                    <div key={subsessao.id} className={styles.subsessaoItem}>
                      <Checkbox
                        inputId={`subsessao-${subsessao.id}`}
                        checked={selectedSubsessoes.includes(subsessao.id)}
                        onChange={() => handleSubsessaoSelect(subsessao.id)}
                      />
                      <label htmlFor={`subsessao-${subsessao.id}`}>
                        {`${formatarData(subsessao.inicio)} - ${formatarHora(subsessao.inicio)}`}
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </nav>

      <div className={styles.content}>
        <div className={`${styles.eventoCard} mb-3`}>
          <span className={styles.eventoEyebrow}>Publicações</span>
          <h1 className="h-editorial">{evento.nomeEvento}</h1>
        </div>

        {anais && (
          <div className={`${styles.eventoCard} ${styles.anaisCard} mb-3`}>
            <span className={styles.eventoEyebrow}>Anais</span>
            <h2 className={styles.anaisTitulo}>{anais.titulo}</h2>
            <ul className={styles.anaisLista}>
              {anais.pdf?.url && (
                <li>
                  <a href={anais.pdf.url} target="_blank" rel="noopener noreferrer">
                    <RiDownloadLine /> PDF
                    {anais.pdf.totalPaginas
                      ? ` · ${anais.pdf.totalPaginas.toLocaleString("pt-BR")} páginas`
                      : ""}
                  </a>
                </li>
              )}
              {anais.pdf?.volumes?.map((volume) => (
                <li key={volume.url}>
                  <a href={volume.url} target="_blank" rel="noopener noreferrer">
                    <RiDownloadLine /> Volume {volume.numero} · {volume.nome}
                    {volume.paginas
                      ? ` · ${volume.paginas.toLocaleString("pt-BR")} páginas`
                      : ""}
                    {volume.trabalhos
                      ? ` · ${volume.trabalhos.toLocaleString("pt-BR")} trabalhos`
                      : ""}
                  </a>
                </li>
              ))}
              {anais.pdf?.zipUrl && (
                <li>
                  <a href={anais.pdf.zipUrl} rel="noopener noreferrer">
                    <RiDownloadLine /> Todos os volumes (.zip)
                  </a>
                </li>
              )}
              {anais.docx?.url && (
                <li>
                  <a href={anais.docx.url} rel="noopener noreferrer">
                    <RiDownloadLine /> Word (.docx)
                  </a>
                </li>
              )}
            </ul>
          </div>
        )}

        <div className={`${styles.searchBox} mb-3`}>
          <div className="p-inputgroup">
            <span className="p-inputgroup-addon">
              <RiSearchLine size={16} />
            </span>
            <InputText
              placeholder="Buscar por nome ou título..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {filteredPublicacoes?.length === 0 || !filteredPublicacoes[0].Resumo ? (
          <NoData message="Nenhuma publicação encontrada com os filtros selecionados" />
        ) : (
          filteredPublicacoes?.map((publicacao) => (
            <div key={publicacao.id} className={styles.pubItem}>
              <div className={styles.pubTags}>
                <span>{publicacao.categoria} · {getInstituicaoSigla(publicacao)}</span>
                <span>{publicacao.Resumo?.area?.area}</span>
              </div>
              <h3 className={`preserve-line-breaks ${styles.pubTitle}`}>
                {publicacao.Resumo?.titulo}
              </h3>
              <div className={styles.pubMeta}>
                <RiGroupLine />
                <p>
                  {publicacao.Resumo?.participacoes?.map((p, index) => (
                    <span key={p.user.id}>
                      {`${p.user.nome} (${p.cargo.toLowerCase()})`}
                      {index < publicacao.Resumo.participacoes.length - 1 ? ", " : ""}
                    </span>
                  ))}
                </p>
              </div>
              <Link
                href={`/evento/${params.eventoSlug}/edicao/${params.edicao}/publicacoes/${publicacao.id}`}
                className={styles.pubLink}
              >
                <RiEyeLine />
                Ver trabalho
              </Link>
            </div>
          ))
        )}
      </div>
    </main>
  );
};
