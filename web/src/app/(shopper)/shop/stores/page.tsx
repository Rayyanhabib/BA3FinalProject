"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";
import { Button, EmptyState, ErrorMessage, PageHeader } from "@/components/ui";
import { useLocation } from "@/lib/location";
import { loadStores } from "../browse/_data";
import { SkeletonTiles, StoreGrid, styles, useAsync } from "../browse/_parts";
import { StoreMap } from "./_map";

export default function StoresPage() {
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  const [view, setView] = useState<"list" | "map">("list");
  const [selected, setSelected] = useState<number | null>(null);
  const { region, ready } = useLocation();
  const regionId = region?.id;
  const stores = useAsync(() => (regionId ? loadStores({ q, sort: "rating", region: regionId }) : Promise.resolve([])), [q, regionId]);

  if (!ready) return <SkeletonTiles count={4} />;
  if (!region) {
    return (
      <>
        <PageHeader title="Stores" />
        <EmptyState title="Pick a place first" action={<Button href="/shop">Choose a place</Button>}>
          {null}
        </EmptyState>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Stores" />

      <div className={styles.searchRow}>
        <form
          className={styles.search}
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            setQ(text.trim());
          }}
        >
          <Icon name="search" size={20} />
          <label htmlFor="stores-q" className="sr-only">
            Search stores or towns
          </label>
          <input id="stores-q" type="search" enterKeyHint="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Store or town" />
        </form>
        <div className={styles.pills} role="group" aria-label="View" style={{ margin: 0, flex: "none" }}>
          <button type="button" className={styles.pill} aria-pressed={view === "list"} onClick={() => setView("list")}>
            List
          </button>
          <button type="button" className={styles.pill} aria-pressed={view === "map"} onClick={() => setView("map")}>
            Map
          </button>
        </div>
      </div>

      <div aria-live="polite">
        {stores.loading && <SkeletonTiles count={4} />}
        {stores.error && <ErrorMessage message={stores.error} onRetry={stores.reload} />}
        {stores.data && stores.data.length === 0 && (
          <EmptyState
            title={q ? "No store with that name" : "No stores yet"}
            action={
              q ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setText("");
                    setQ("");
                  }}
                >
                  Show all stores
                </Button>
              ) : undefined
            }
          >
            {q ? "Try a shorter name, or a town like Bloomington." : "Stores will appear here once they join."}
          </EmptyState>
        )}
        {stores.data && stores.data.length > 0 && view === "list" && <StoreGrid stores={stores.data} />}
        {stores.data && stores.data.length > 0 && view === "map" && (
          <StoreMap stores={stores.data} selected={selected} onSelect={setSelected} />
        )}
      </div>
    </>
  );
}
