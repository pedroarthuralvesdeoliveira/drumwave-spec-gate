import { useCallback, useState } from 'react';
import { defaultRunId, runs } from './data/runs';
import { Header } from './components/Header';
import { Pain } from './components/Pain';
import { Flow } from './components/Flow';
import { RunCards } from './components/RunCards';
import { Comparison } from './components/Comparison';
import { RunDetail } from './components/RunDetail';
import { Footer } from './components/Footer';

export function App() {
  const [selectedId, setSelectedId] = useState(defaultRunId);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const selected = runs.find((run) => run.run.id === selectedId) ?? runs[0];

  const toggleCriterion = useCallback((id: string) => {
    setExpanded((current) => ({ ...current, [id]: !current[id] }));
  }, []);

  const expandAll = useCallback(
    (open: boolean) => {
      setExpanded((current) => {
        const next = { ...current };
        for (const criterion of selected.criteria) next[criterion.id] = open;
        return next;
      });
    },
    [selected.criteria],
  );


  return (
    <div className="page">
      <a className="skip-link" href="#detalhe">
        Pular para a evidência da execução selecionada
      </a>

      <Header />
      <main>
        <Pain />
        <Flow />
        <RunCards runs={runs} selectedId={selected.run.id} onSelect={setSelectedId} />
        <Comparison runs={runs} selectedId={selected.run.id} onSelect={setSelectedId} />
        <RunDetail
          run={selected}
          expanded={expanded}
          onToggleCriterion={toggleCriterion}
          onExpandAll={expandAll}
        />
      </main>
      <Footer />
    </div>
  );
}
