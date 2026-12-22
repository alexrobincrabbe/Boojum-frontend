import { useState, useEffect, useRef, useCallback } from 'react';
import { toast } from 'react-toastify';
import { dashboardAPI } from '../../../services/api';
import { Loading } from '../../../components/Loading';
import {
  BLOCKED_USERS_CHANGED_EVENT,
  getBlockedUsers,
  unblockUser,
} from '../../../utils/moderation';

interface ChatColorChoice {
  value: string;
  label: string;
}

interface ChatSettingsTabProps {
  bundle?: {
    chat_color?: string;
    chat_color_choices?: ChatColorChoice[];
    profanity_filter?: boolean;
  } | null;
}

const ChatSettingsTab = ({ bundle }: ChatSettingsTabProps) => {
  const [chatColor, setChatColor] = useState<string | null>(null); // Start as null, load from bundle
  const [chatColorChoices, setChatColorChoices] = useState<ChatColorChoice[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const isInitialMount = useRef(true);
  const initialChatColor = useRef<string | null>(null);

  const refreshBlockedUsers = useCallback(() => {
    setBlockedUsers(getBlockedUsers());
  }, []);

  useEffect(() => {
    refreshBlockedUsers();
    const onBlockedUsersChanged = () => refreshBlockedUsers();
    window.addEventListener(BLOCKED_USERS_CHANGED_EVENT, onBlockedUsersChanged);
    window.addEventListener('storage', onBlockedUsersChanged);
    return () => {
      window.removeEventListener(BLOCKED_USERS_CHANGED_EVENT, onBlockedUsersChanged);
      window.removeEventListener('storage', onBlockedUsersChanged);
    };
  }, [refreshBlockedUsers]);

  const handleUnblock = (username: string) => {
    unblockUser(username);
    refreshBlockedUsers();
    toast.success(`${username} has been unblocked on this device.`);
  };

  useEffect(() => {
    const initFromBundle = () => {
      if (bundle && bundle.chat_color) {
        const fetchedColor = bundle.chat_color;
        setChatColor(fetchedColor);
        initialChatColor.current = fetchedColor;
        setChatColorChoices(bundle.chat_color_choices || []);
        isInitialMount.current = false;
        setLoading(false);
        return true;
      }
      return false;
    };

    if (initFromBundle()) return;

    const fetchData = async () => {
      try {
        const data = await dashboardAPI.getDashboardData();
        const fetchedColor = data.chat_color || '#E38614';
        setChatColor(fetchedColor);
        initialChatColor.current = fetchedColor;
        setChatColorChoices(data.chat_color_choices || []);
        isInitialMount.current = false;
      } catch (error: any) {
        // Silently handle 401 errors (unauthorized) - user shouldn't see this tab anyway
        if (error.response?.status === 401) {
          setLoading(false);
          isInitialMount.current = false;
          return;
        }
        console.error('Error fetching dashboard data:', error);
        toast.error('Error loading dashboard data');
        isInitialMount.current = false;
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [bundle]);

  // Auto-save when chat color changes (skip initial mount)
  useEffect(() => {
    if (isInitialMount.current || chatColor === null || chatColor === initialChatColor.current) {
      return;
    }
    
    const saveSettings = async () => {
      try {
        // Get current profanity filter from backend
        const currentProfanityFilter = bundle?.profanity_filter ?? true;
        await dashboardAPI.updateChatSettings(chatColor, currentProfanityFilter);
        initialChatColor.current = chatColor;
        toast.success('Chat color updated');
      } catch (error: any) {
        toast.error(error.response?.data?.error || 'Error updating chat color');
        // Revert on error
        setChatColor(initialChatColor.current);
      }
    };

    saveSettings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatColor]);


  const handleColorSelect = (colorValue: string) => {
    setChatColor(colorValue);
  };

  if (loading) {
    return (
      <div className="tab-content">
        <Loading minHeight="400px" />
      </div>
    );
  }

  return (
    <div className="tab-content">
      <div className="chat-content">
        <div id="chat-form">
          <label>Chat Color:</label>
          <div className="chat-color-list">
            {chatColorChoices.map((choice) => (
              <button
                key={choice.value}
                type="button"
                className={`chat-color-item ${chatColor === choice.value ? 'selected' : ''}`}
                onClick={() => handleColorSelect(choice.value)}
                style={{ color: choice.value }}
                disabled={chatColor === null}
              >
                {choice.label}
              </button>
            ))}
          </div>
        </div>

        <div className="blocked-users-section">
          <label>Blocked Users</label>
          <p className="blocked-users-hint">
            Blocked users are hidden from chat, forum replies, and doodle comments on this device.
          </p>
          {blockedUsers.length > 0 ? (
            <ul className="blocked-users-list no-bullet-list">
              {blockedUsers.map((username) => (
                <li key={username} className="blocked-user-item">
                  <span className="blocked-user-name">{username}</span>
                  <button
                    type="button"
                    className="unblock-user-button"
                    onClick={() => handleUnblock(username)}
                  >
                    Unblock
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="blocked-users-empty">You have not blocked anyone on this device.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default ChatSettingsTab;


