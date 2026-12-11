// Top-level view switch: landing -> create -> chat. The companion lives in the
// store and persists locally, so returning users land straight in conversation.

import { useEffect, useState } from "react";
import { Landing } from "./components/Landing";
import { CreateFlow } from "./components/CreateFlow";
import { CompanionWorld } from "./components/CompanionWorld";
import { PixGlyph } from "./components/PixGlyph";
import { useCompanion } from "./state/companion";
import type { Companion } from "./lib/types";

type View = "landing" | "create" | "chat";

export default function App() {
  const { companion, loaded, setCompanion, update, reset } = useCompanion();
  const [view, setView] = useState<View>("landing");

  // Once storage hydrates, returning users go straight to their companion.
  useEffect(() => {
    if (loaded && companion) setView("chat");
  }, [loaded, companion]);

  if (!loaded) {
    return (
      <div className="app app--center">
        <div className="splash">
          <PixGlyph size={34} />
          <span className="logo-word">PIXE</span>
        </div>
      </div>
    );
  }

  const handleCreated = (c: Companion) => {
    setCompanion(c);
    setView("chat");
  };

  // "Start over" forgets the current companion and begins a fresh creation.
  const handleStartOver = () => {
    reset();
    setView("create");
  };

  if (view === "chat" && companion) {
    return (
      <div className="app">
        <CompanionWorld
          companion={companion}
          onUpdate={update}
          onLeave={() => setView("landing")}
        />
      </div>
    );
  }

  if (view === "create") {
    return (
      <div className="app app--center">
        <CreateFlow onDone={handleCreated} onBack={() => setView("landing")} />
      </div>
    );
  }

  return (
    <div className="app">
      <Landing
        onStart={handleStartOver}
        hasCompanion={Boolean(companion)}
        companionName={companion?.name}
        onContinue={() => setView("chat")}
      />
    </div>
  );
}
