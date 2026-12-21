import { useCallback, useEffect, useState } from 'react';
import { adminAPI } from '../../services/api';
import { toast } from 'react-toastify';
import { Save, Trash2 } from 'lucide-react';

export interface DailyBoardBotRecord {
  id: number;
  user_id: number;
  username: string;
  display_name: string;
  profile_url: string;
  game_bot_id: number | null;
  enabled: boolean;
  speed_skill: number;
  word_length_skill: number;
  play_chance: number;
  played_today: boolean;
}

interface AvailableLiveBot {
  game_bot_id: number;
  user_id: number;
  username: string;
  display_name: string;
  room_name: string;
  word_length_factor: number;
}

interface TodayBoard {
  id: number;
  title: string;
  date: string;
  time_limit: number;
}

const DailyBoardBotsPanel = () => {
  const [bots, setBots] = useState<DailyBoardBotRecord[]>([]);
  const [availableLiveBots, setAvailableLiveBots] = useState<AvailableLiveBot[]>([]);
  const [todayBoard, setTodayBoard] = useState<TodayBoard | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [addGameBotId, setAddGameBotId] = useState<number | ''>('');
  const [addUsername, setAddUsername] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const selected = bots.find((b) => b.id === selectedId) ?? null;
  const isBusy = isSaving || isAdding || isDeleting;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminAPI.listDailyBots();
      const nextBots: DailyBoardBotRecord[] = data.bots || [];
      setBots(nextBots);
      setAvailableLiveBots(data.available_live_bots || []);
      setTodayBoard(data.today_board || null);
      setSelectedId((current) => {
        if (current && nextBots.some((b) => b.id === current)) return current;
        return nextBots[0]?.id ?? null;
      });
    } catch {
      toast.error('Failed to load daily board bots');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const updateSelected = (patch: Partial<DailyBoardBotRecord>) => {
    if (!selectedId) return;
    setBots((prev) => prev.map((b) => (b.id === selectedId ? { ...b, ...patch } : b)));
  };

  const handleSave = async () => {
    if (!selected || isBusy) return;
    setIsSaving(true);
    try {
      const updated = await adminAPI.updateDailyBot(selected.id, {
        enabled: selected.enabled,
        speed_skill: selected.speed_skill,
        word_length_skill: selected.word_length_skill,
        play_chance: selected.play_chance,
      });
      setBots((prev) => prev.map((b) => (b.id === updated.id ? { ...b, ...updated } : b)));
      toast.success('Daily board bot saved');
    } catch {
      toast.error('Failed to save daily board bot');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddLiveBot = async () => {
    if (!addGameBotId || isBusy) return;
    setIsAdding(true);
    try {
      const created = await adminAPI.createDailyBot({ game_bot_id: Number(addGameBotId) });
      toast.success(`Added ${created.display_name} to the daily board`);
      setAddGameBotId('');
      await load();
      setSelectedId(created.id);
    } catch (e: unknown) {
      const err = e as { response?: { data?: { error?: string } } };
      toast.error(err.response?.data?.error || 'Failed to add daily board bot');
    } finally {
      setIsAdding(false);
    }
  };

  const handleAddUsername = async () => {
    const username = addUsername.trim();
    if (!username || isBusy) return;
    setIsAdding(true);
    try {
      const created = await adminAPI.createDailyBot({ username });
      toast.success(`Added ${created.display_name} to the daily board`);
      setAddUsername('');
      await load();
      setSelectedId(created.id);
    } catch (e: unknown) {
      const err = e as { response?: { data?: { error?: string } } };
      toast.error(err.response?.data?.error || 'Failed to add daily board bot');
    } finally {
      setIsAdding(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (isBusy) return;
    if (!window.confirm('Remove this player from the daily board bot roster? Their account is kept.')) {
      return;
    }
    setIsDeleting(true);
    try {
      await adminAPI.deleteDailyBot(id);
      toast.success('Removed from daily board bots');
      if (selectedId === id) setSelectedId(null);
      await load();
    } catch {
      toast.error('Failed to remove daily board bot');
    } finally {
      setIsDeleting(false);
    }
  };

  if (loading) {
    return <p>Loading…</p>;
  }

  return (
    <div className="bot-control-layout">
      <aside className="bot-list-panel">
        <div className="bot-create-form">
          <select
            value={addGameBotId}
            onChange={(e) => setAddGameBotId(e.target.value ? Number(e.target.value) : '')}
            disabled={isBusy || availableLiveBots.length === 0}
          >
            <option value="">
              {availableLiveBots.length === 0 ? 'All live bots already added' : 'Add a live-room bot…'}
            </option>
            {availableLiveBots.map((bot) => (
              <option key={bot.game_bot_id} value={bot.game_bot_id}>
                {bot.display_name} ({bot.room_name})
              </option>
            ))}
          </select>
          <button
            type="button"
            className="bot-create-submit-btn"
            onClick={handleAddLiveBot}
            disabled={isBusy || !addGameBotId}
          >
            {isAdding ? 'Adding…' : 'Add live bot'}
          </button>
          <input
            placeholder="Or add by username"
            value={addUsername}
            onChange={(e) => setAddUsername(e.target.value)}
            disabled={isBusy}
          />
          <button
            type="button"
            className="bot-create-submit-btn"
            onClick={handleAddUsername}
            disabled={isBusy || !addUsername.trim()}
          >
            {isAdding ? 'Adding…' : 'Add username'}
          </button>
        </div>
        <ul className="bot-list">
          {bots.map((b) => (
            <li key={b.id}>
              <button
                type="button"
                className={selectedId === b.id ? 'active' : ''}
                onClick={() => setSelectedId(b.id)}
              >
                <span className="bot-list-name">{b.display_name}</span>
                <span className="bot-list-room">
                  Speed {b.speed_skill} · Length {b.word_length_skill}
                </span>
                {!b.enabled && <span className="bot-list-inactive">off</span>}
                {b.played_today && <span className="bot-list-played">played today</span>}
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <section className="bot-editor-panel">
        {!selected ? (
          <p className="bot-editor-empty">Select a daily board bot, or add one from the list.</p>
        ) : (
          <>
            <div className="bot-editor-toolbar">
              <h2>{selected.display_name}</h2>
              <div className="bot-editor-actions">
                <button type="button" className="btn-save" onClick={handleSave} disabled={isBusy}>
                  <Save size={16} /> {isSaving ? 'Saving…' : 'Save'}
                </button>
                <button
                  type="button"
                  className="btn-delete"
                  onClick={() => handleDelete(selected.id)}
                  disabled={isBusy}
                >
                  <Trash2 size={16} /> {isDeleting ? 'Removing…' : 'Remove'}
                </button>
              </div>
            </div>

            {todayBoard ? (
              <p className="bot-field-hint daily-bot-today">
                Today: {todayBoard.title} ({todayBoard.date}, {todayBoard.time_limit}s).
                {selected.played_today
                  ? ' This bot already has a score on today\'s board.'
                  : ' This bot has not played today yet.'}
              </p>
            ) : (
              <p className="bot-field-hint daily-bot-today">No daily board is scheduled for today.</p>
            )}

            <label className="bot-field bot-field-checkbox">
              <input
                type="checkbox"
                checked={selected.enabled}
                onChange={(e) => updateSelected({ enabled: e.target.checked })}
              />
              <span>Play the daily board</span>
            </label>
            <p className="bot-field-hint">
              Each daily bot job run picks one enabled bot who has not scored yet today.
            </p>

            <label className="bot-field">
              <span>Speed skill ({selected.speed_skill})</span>
              <input
                type="range"
                min={1}
                max={10}
                value={selected.speed_skill}
                onChange={(e) => updateSelected({ speed_skill: Number(e.target.value) })}
              />
              <span className="bot-field-hint">1 = fewer words, 10 = more words.</span>
            </label>

            <label className="bot-field">
              <span>Word length skill ({selected.word_length_skill})</span>
              <input
                type="range"
                min={1}
                max={10}
                value={selected.word_length_skill}
                onChange={(e) => updateSelected({ word_length_skill: Number(e.target.value) })}
              />
              <span className="bot-field-hint">1 = shorter words, 10 = longer words.</span>
            </label>

            <label className="bot-field">
              <span>Play chance ({selected.play_chance}%)</span>
              <input
                type="range"
                min={0}
                max={100}
                value={selected.play_chance}
                onChange={(e) => updateSelected({ play_chance: Number(e.target.value) })}
              />
              <span className="bot-field-hint">
                Chance this bot submits a score when selected. Default is 70%.
              </span>
            </label>

            {selected.game_bot_id ? (
              <p className="bot-field-hint">This player is also a live-room bot.</p>
            ) : (
              <p className="bot-field-hint">Username: {selected.username}</p>
            )}
          </>
        )}
      </section>
    </div>
  );
};

export default DailyBoardBotsPanel;
