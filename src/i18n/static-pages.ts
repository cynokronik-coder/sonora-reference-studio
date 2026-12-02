/**
 * Additional exact-string translations for static Sonora UI copy.
 *
 * The main i18n catalogue remains the typed dictionary for curated messages.
 * This companion catalogue stores strings extracted from static JSX and from
 * reusable audio UI metadata so every visible page can be localized completely.
 */
export type StaticLanguage = 'en' | 'fr' | 'es' | 'de' | 'it' | 'nl' | 'ptBR' | 'ja' | 'zhCN' | 'ko';

type StaticRow = readonly [
  key: string,
  en: string,
  fr: string,
  es: string,
  de: string,
  it: string,
  nl: string,
  ptBR: string,
  ja: string,
  zhCN: string,
  ko: string,
];

const staticRows: StaticRow[] = [
  ["A · Original mix", "A · Original mix", "A · Mix d’origine", "A · Mezcla original", "A · Originalmix", "A · Mix originale", "A · Originele mix", "A · Mix original", "A · 元のミックス", "A · 原始混音", "A · 원본 믹스"],
  ["About confidence", "About confidence", "À propos de la confiance", "Acerca de la confianza", "Zur Konfidenz", "Informazioni sull’affidabilità", "Over betrouwbaarheid", "Sobre a confiança", "信頼度について", "关于置信度", "신뢰도 안내"],
  ["Advanced matching", "Advanced matching", "Correspondance avancée", "Ajuste avanzado", "Erweiterter Abgleich", "Confronto avanzato", "Geavanceerde matching", "Correspondência avançada", "詳細マッチング", "高级匹配", "고급 매칭"],
  ["Analyse all", "Analyse all", "Tout analyser", "Analizar todo", "Alles analysieren", "Analizza tutto", "Alles analyseren", "Analisar tudo", "すべて分析", "全部分析", "모두 분석"],
  ["Analysed", "Analysed", "Analysé", "Analizado", "Analysiert", "Analizzato", "Geanalyseerd", "Analisado", "分析済み", "已分析", "분석 완료"],
  ["Analysis pending", "Analysis pending", "Analyse en attente", "Análisis pendiente", "Analyse ausstehend", "Analisi in attesa", "Analyse in wachtrij", "Análise pendente", "分析待ち", "等待分析", "분석 대기 중"],
  ["Analysis ready", "Analysis ready", "Analyse prête", "Análisis listo", "Analyse bereit", "Analisi pronta", "Analyse gereed", "Análise pronta", "分析完了", "分析就绪", "분석 완료"],
  ["Analysis update needed", "Analysis update needed", "Mise à jour de l’analyse requise", "Se necesita actualizar el análisis", "Analyse muss aktualisiert werden", "È necessario aggiornare l’analisi", "Analyse moet worden bijgewerkt", "É necessário atualizar a análise", "分析の更新が必要です", "需要更新分析", "분석 업데이트 필요"],
  ["Apply", "Apply", "Appliquer", "Aplicar", "Anwenden", "Applica", "Toepassen", "Aplicar", "適用", "应用", "적용"],
  ["Audition reference", "Audition reference", "Écouter la référence", "Escuchar referencia", "Referenz anhören", "Ascolta riferimento", "Referentie beluisteren", "Ouvir referência", "リファレンスを試聴", "试听参考音轨", "레퍼런스 청음"],
  ["Auditioning", "Auditioning", "Écoute en cours", "Escuchando", "Wird angehört", "Ascolto in corso", "Bezig met beluisteren", "Ouvindo", "試聴中", "试听中", "청음 중"],
  ["Average", "Average", "Moyenne", "Promedio", "Durchschnitt", "Media", "Gemiddelde", "Média", "平均", "平均值", "평균"],
  ["Awaiting analysis", "Awaiting analysis", "En attente d’analyse", "Esperando el análisis", "Wartet auf Analyse", "In attesa dell’analisi", "Wacht op analyse", "Aguardando análise", "分析待ち", "等待分析", "분석 대기"],
  ["B · Reference Match", "B · Reference Match", "B · Correspondance de référence", "B · Reference Match", "B · Referenzabgleich", "B · Reference Match", "B · Reference Match", "B · Correspondência de referência", "B · リファレンスマッチ", "B · 参考匹配", "B · 레퍼런스 매칭"],
  ["Chorus only", "Chorus only", "Refrain uniquement", "Solo estribillo", "Nur Refrain", "Solo ritornello", "Alleen refrein", "Apenas refrão", "サビのみ", "仅副歌", "후렴만"],
  ["Exact occurrence · {0}", "Exact occurrence · {0}", "Occurrence exacte · {0}", "Aparición exacta · {0}", "Exakte Stelle · {0}", "Occorrenza esatta · {0}", "Exacte passage · {0}", "Ocorrência exata · {0}", "正確な出現箇所 · {0}", "精确片段 · {0}", "정확한 구간 · {0}"],
  ["Exact target occurrence", "Exact target occurrence", "Occurrence exacte de la cible", "Aparición exacta del objetivo", "Exakte Zielstelle", "Occorrenza esatta dell’obiettivo", "Exacte doelpassage", "Ocorrência exata do alvo", "ターゲットの正確な箇所", "目标精确片段", "대상의 정확한 구간"],
  ["Exclude above", "Exclude above", "Exclure au-dessus de", "Excluir por encima de", "Oberhalb ausschließen", "Escludi sopra", "Boven uitsluiten", "Excluir acima de", "上側を除外", "排除高于", "초과 주파수 제외"],
  ["Exclude below", "Exclude below", "Exclure en dessous de", "Excluir por debajo de", "Unterhalb ausschließen", "Escludi sotto", "Onder uitsluiten", "Excluir abaixo de", "下側を除外", "排除低于", "미만 주파수 제외"],
  ["Full track", "Full track", "Piste entière", "Pista completa", "Gesamter Track", "Traccia intera", "Volledige track", "Faixa completa", "トラック全体", "整首音轨", "전체 트랙"],
  ["Generate chain", "Generate chain", "Générer la chaîne", "Generar cadena", "Kette erzeugen", "Genera catena", "Keten genereren", "Gerar cadeia", "チェーンを生成", "生成处理链", "체인 생성"],
  ["Generated processing chain", "Generated processing chain", "Chaîne de traitement générée", "Cadena de procesamiento generada", "Generierte Verarbeitungskette", "Catena di elaborazione generata", "Gegenereerde signaalketen", "Cadeia de processamento gerada", "生成された処理チェーン", "已生成处理链", "생성된 프로세싱 체인"],
  ["How to read these measurements", "How to read these measurements", "Comment lire ces mesures", "Cómo interpretar estas mediciones", "So liest du diese Messwerte", "Come leggere queste misurazioni", "Deze metingen lezen", "Como interpretar estas medições", "測定値の見方", "如何理解这些测量值", "측정값 읽는 방법"],
  ["Integrated loudness", "Integrated loudness", "Sonie intégrée", "Sonoridad integrada", "Integrierte Lautheit", "Loudness integrata", "Geïntegreerde luidheid", "Loudness integrada", "統合ラウドネス", "综合响度", "통합 라우드니스"],
  ["Live DSP block budget", "Live DSP block budget", "Budget de blocs DSP en temps réel", "Presupuesto de bloques DSP en tiempo real", "Live-DSP-Blockbudget", "Budget dei blocchi DSP in tempo reale", "Budget voor realtime DSP-blokken", "Orçamento de blocos DSP em tempo real", "リアルタイムDSPブロック予算", "实时 DSP 区块预算", "실시간 DSP 블록 예산"],
  ["Loop selected section", "Loop selected section", "Boucler la section sélectionnée", "Repetir la sección seleccionada", "Ausgewählten Abschnitt loopen", "Metti in loop la sezione selezionata", "Geselecteerde sectie herhalen", "Repetir a seção selecionada", "選択したセクションをループ", "循环所选片段", "선택 구간 반복"],
  ["Loudness-matched A/B", "Loudness-matched A/B", "Comparaison A/B à niveau sonore égalisé", "Comparación A/B con sonoridad igualada", "Lautheitsangepasster A/B-Vergleich", "Confronto A/B con loudness pareggiata", "A/B-vergelijking met gelijk volume", "Comparação A/B com loudness igualada", "ラウドネスを揃えたA/B比較", "响度匹配的 A/B 对比", "라우드니스 매칭 A/B 비교"],
  ["Match intensity", "Match intensity", "Intensité de correspondance", "Intensidad de ajuste", "Abgleichintensität", "Intensità del confronto", "Match-intensiteit", "Intensidade da correspondência", "マッチング強度", "匹配强度", "매칭 강도"],
  ["Measured differences", "Measured differences", "Écarts mesurés", "Diferencias medidas", "Gemessene Unterschiede", "Differenze misurate", "Gemeten verschillen", "Diferenças medidas", "測定差", "测量差异", "측정된 차이"],
  ["Measured master (offline render)", "Measured master (offline render)", "Master mesuré (rendu hors ligne)", "Máster medido (renderizado sin conexión)", "Gemessener Master (Offline-Render)", "Master misurato (render offline)", "Gemeten master (offline-render)", "Master medido (renderização offline)", "測定済みマスター（オフラインレンダー）", "已测量母带（离线渲染）", "측정된 마스터(오프라인 렌더)"],
  ["Mono compatibility", "Mono compatibility", "Compatibilité mono", "Compatibilidad mono", "Monokompatibilität", "Compatibilità mono", "Monocompatibiliteit", "Compatibilidade mono", "モノ互換性", "单声道兼容性", "모노 호환성"],
  ["Mute reference", "Mute reference", "Couper la référence", "Silenciar referencia", "Referenz stummschalten", "Disattiva riferimento", "Referentie dempen", "Silenciar referência", "リファレンスをミュート", "静音参考音轨", "레퍼런스 음소거"],
  ["Peak-to-loudness ratio", "Peak-to-loudness ratio", "Rapport crête/sonie", "Relación pico-sonoridad", "Peak-Lautheits-Verhältnis", "Rapporto picco/loudness", "Piek-luidheidsverhouding", "Relação pico/loudness", "ピーク対ラウドネス比", "峰值响度比", "피크 대 라우드니스 비율"],
  ["Prepare A/B audition", "Prepare A/B audition", "Préparer l’écoute A/B", "Preparar escucha A/B", "A/B-Vergleich vorbereiten", "Prepara ascolto A/B", "A/B-luistersessie voorbereiden", "Preparar audição A/B", "A/B試聴を準備", "准备 A/B 试听", "A/B 청음 준비"],
  ["Preview only — nothing has been applied to the master yet.", "Preview only — nothing has been applied to the master yet.", "Aperçu uniquement — rien n’a encore été appliqué au master.", "Solo vista previa: aún no se ha aplicado nada al máster.", "Nur Vorschau – auf den Master wurde noch nichts angewendet.", "Solo anteprima: non è stato ancora applicato nulla al master.", "Alleen voorbeeld — er is nog niets op de master toegepast.", "Apenas pré-visualização — nada foi aplicado ao master ainda.", "プレビューのみ — マスターにはまだ何も適用されていません。", "仅预览 — 尚未对母带应用任何处理。", "미리보기 전용 — 아직 마스터에 적용된 내용이 없습니다."],
  ["Re-analyse audio", "Re-analyse audio", "Réanalyser l’audio", "Volver a analizar el audio", "Audio erneut analysieren", "Rianalizza l’audio", "Audio opnieuw analyseren", "Reanalisar o áudio", "オーディオを再分析", "重新分析音频", "오디오 다시 분석"],
  ["Ready to compare", "Ready to compare", "Prêt pour la comparaison", "Listo para comparar", "Bereit zum Vergleichen", "Pronto per il confronto", "Klaar om te vergelijken", "Pronto para comparar", "比較の準備完了", "可以开始比较", "비교 준비 완료"],
  ["Rebuild audition", "Rebuild audition", "Reconstruire l’écoute", "Reconstruir la escucha", "Vorschau neu aufbauen", "Ricostruisci ascolto", "Luistersessie opnieuw opbouwen", "Reconstruir audição", "試聴を再構築", "重建试听", "청음 다시 구성"],
  ["Reference Match controls", "Reference Match controls", "Commandes de correspondance de référence", "Controles de Reference Match", "Referenzabgleich-Steuerung", "Controlli Reference Match", "Reference Match-bediening", "Controles de correspondência de referência", "リファレンスマッチのコントロール", "参考匹配控制", "레퍼런스 매칭 제어"],
  ["Remove reference", "Remove reference", "Supprimer la référence", "Eliminar referencia", "Referenz entfernen", "Rimuovi riferimento", "Referentie verwijderen", "Remover referência", "リファレンスを削除", "移除参考音轨", "레퍼런스 제거"],
  ["Render time", "Render time", "Temps de rendu", "Tiempo de renderizado", "Renderzeit", "Tempo di rendering", "Rendertijd", "Tempo de renderização", "レンダー時間", "渲染时间", "렌더 시간"],
  ["Section audition", "Section audition", "Écoute de section", "Escucha de sección", "Abschnitt anhören", "Ascolto sezione", "Sectie beluisteren", "Audição de seção", "セクション試聴", "片段试听", "구간 청음"],
  ["Stop section loop", "Stop section loop", "Arrêter la boucle de section", "Detener el bucle de sección", "Abschnittsschleife stoppen", "Ferma loop sezione", "Sectielus stoppen", "Parar o loop da seção", "セクションループを停止", "停止片段循环", "구간 루프 중지"],
  ["Target", "Target", "Cible", "Objetivo", "Ziel", "Obiettivo", "Doel", "Alvo", "ターゲット", "目标", "대상"],
  ["Tonal comparison", "Tonal comparison", "Comparaison tonale", "Comparación tonal", "Klangvergleich", "Confronto tonale", "Klankvergelijking", "Comparação tonal", "音色比較", "音色对比", "톤 비교"],
  ["True peak", "True peak", "True peak", "Pico verdadero", "True Peak", "True peak", "True peak", "True peak", "トゥルーピーク", "真峰值", "트루피크"],
  ["Update analyses", "Update analyses", "Mettre à jour les analyses", "Actualizar análisis", "Analysen aktualisieren", "Aggiorna analisi", "Analyses bijwerken", "Atualizar análises", "分析を更新", "更新分析", "분석 업데이트"],
  ["Weighted blend · all references", "Weighted blend · all references", "Mélange pondéré · toutes les références", "Combinación ponderada · todas las referencias", "Gewichtete Mischung · alle Referenzen", "Combinazione ponderata · tutti i riferimenti", "Gewogen mix · alle referenties", "Combinação ponderada · todas as referências", "加重ブレンド · すべてのリファレンス", "加权混合 · 所有参考音轨", "가중 혼합 · 모든 레퍼런스"],
  ["What is reference matching?", "What is reference matching?", "Qu’est-ce que la correspondance de référence ?", "¿Qué es la comparación de referencia?", "Was ist Referenzabgleich?", "Cos’è il confronto con riferimento?", "Wat is referentiematching?", "O que é correspondência de referência?", "リファレンスマッチとは？", "什么是参考匹配？", "레퍼런스 매칭이란?"],
  ["What is tonal balance?", "What is tonal balance?", "Qu’est-ce que l’équilibre tonal ?", "¿Qué es el equilibrio tonal?", "Was ist Klangbalance?", "Cos’è l’equilibrio tonale?", "Wat is klankbalans?", "O que é equilíbrio tonal?", "音色バランスとは？", "什么是音色平衡？", "톤 밸런스란?"],
  ["Your Track", "Your Track", "Votre piste", "Tu pista", "Dein Track", "La tua traccia", "Jouw track", "Sua faixa", "あなたのトラック", "你的音轨", "내 트랙"]
];

function buildLocale(index: number): Record<string, string> {
  return Object.fromEntries(staticRows.map((row) => [row[0], row[index]]));
}

export const staticLocaleTranslations: Record<StaticLanguage, Record<string, string>> = {
  en: buildLocale(1),
  fr: buildLocale(2),
  es: buildLocale(3),
  de: buildLocale(4),
  it: buildLocale(5),
  nl: buildLocale(6),
  ptBR: buildLocale(7),
  ja: buildLocale(8),
  zhCN: buildLocale(9),
  ko: buildLocale(10),
};
