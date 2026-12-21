import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useOnboarding } from '../contexts/OnboardingContext';
import { authAPI, lobbyAPI, dashboardAPI, forumAPI, pointsAPI } from '../services/api';
import {
  POINTS_AWARDED_EVENT,
  formatCompactPoints,
  type PointsPayload,
} from '../utils/pointsToasts';
import { playSound } from '../utils/sounds';
import { ReportContentButton } from './ReportContentButton';
import { isUserBlocked } from '../utils/moderation';
import { X, Bell, Pin, PinOff, Grid3x3, Lightbulb, Palette, Trophy, CalendarDays, Clock, Star, Fingerprint } from 'lucide-react';
import { toast } from 'react-toastify';
import Joyride from 'react-joyride';

// Define types locally since they're not directly exported from react-joyride
interface Step {
  target: string | HTMLElement;
  content: React.ReactNode;
  title?: React.ReactNode;
  placement?: 'top' | 'top-start' | 'top-end' | 'bottom' | 'bottom-start' | 'bottom-end' | 'left' | 'left-start' | 'left-end' | 'right' | 'right-start' | 'right-end' | 'center' | 'auto';
  disableBeacon?: boolean;
  disableScrolling?: boolean;
  [key: string]: any;
}

interface CallBackProps {
  action: string;
  controlled: boolean;
  index: number;
  lifecycle: string;
  origin: string | null;
  size: number;
  status: string;
  step: Step;
  type: string;
}

const STATUS = {
  IDLE: 'idle',
  READY: 'ready',
  WAITING: 'waiting',
  RUNNING: 'running',
  PAUSED: 'paused',
  SKIPPED: 'skipped',
  FINISHED: 'finished',
  ERROR: 'error',
} as const;
import { PollModal } from './PollModal';
import { PointsGuideModal } from './PointsGuideModal';
import NotificationDropdown from './NotificationDropdown';
import { Username } from './Username';
import { PointsStarBadge } from './PointsStarBadge';
import { CrownBadge } from './CrownBadge';
import { FrameBadge } from './FrameBadge';
import { useDailyChallengeAlerts } from '../hooks/useDailyChallengeAlerts';
import { useTournamentRegistrationAlerts } from '../hooks/useTournamentRegistrationAlerts';
import { useBoardSubmissionAlerts } from '../hooks/useBoardSubmissionAlerts';
import './Layout.css';

const DISCORD_INVITE_URL = 'https://discord.gg/GGypyAW54t';

function DiscordIcon({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
    </svg>
  );
}

// Component to convert anchor tags to React Router Links
const ActivityDescription = ({ html, onLinkClick }: { html: string; onLinkClick: () => void }) => {
  // Parse HTML and convert anchor tags to React Router Links
  const parseHtml = (htmlString: string): React.ReactNode[] => {
    // Normalize profile URLs: convert /viewprofile/ to /profile/
    const normalizedHtml = htmlString.replace(/\/viewprofile\//gi, '/profile/');
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = normalizedHtml;
    
    const elements: React.ReactNode[] = [];
    let keyIndex = 0;
    
    const processNode = (node: Node): void => {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent || '';
        if (text) {
          elements.push(text);
        }
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const element = node as Element;
        if (element.tagName === 'A') {
          const href = element.getAttribute('href') || '';
          const text = element.textContent || '';
          // Normalize profile URLs
          const normalizedHref = href.replace(/\/viewprofile\//gi, '/profile/');
          // Check if it's an internal route (starts with /)
          if (normalizedHref.startsWith('/')) {
            elements.push(
              <Link key={`link-${keyIndex++}`} to={normalizedHref} onClick={onLinkClick}>
                {text}
              </Link>
            );
          } else {
            // External link, keep as anchor
            elements.push(
              <a key={`link-${keyIndex++}`} href={href} target="_blank" rel="noopener noreferrer">
                {text}
              </a>
            );
          }
        } else {
          // For other elements, process children and preserve structure
          const childElements: React.ReactNode[] = [];
          Array.from(element.childNodes).forEach((child) => {
            const childKey = keyIndex++;
            if (child.nodeType === Node.TEXT_NODE) {
              const text = child.textContent || '';
              if (text) {
                childElements.push(text);
              }
            } else if (child.nodeType === Node.ELEMENT_NODE) {
              const childEl = child as Element;
              if (childEl.tagName === 'A') {
                const href = childEl.getAttribute('href') || '';
                const text = childEl.textContent || '';
                // Normalize profile URLs
                const normalizedHref = href.replace(/\/viewprofile\//gi, '/profile/');
                if (normalizedHref.startsWith('/')) {
                  childElements.push(
                    <Link key={`link-${childKey}`} to={normalizedHref} onClick={onLinkClick}>
                      {text}
                    </Link>
                  );
                } else {
                  childElements.push(
                    <a key={`link-${childKey}`} href={href} target="_blank" rel="noopener noreferrer">
                      {text}
                    </a>
                  );
                }
              } else {
                // Recursively process nested elements
                const nestedDiv = document.createElement('div');
                nestedDiv.appendChild(child.cloneNode(true));
                const nestedContent = parseHtml(nestedDiv.innerHTML);
                childElements.push(...nestedContent);
              }
            }
          });
          // Wrap in the same element type if needed, or just add children
          if (childElements.length > 0) {
            elements.push(...childElements);
          }
        }
      }
    };
    
    // Process all nodes
    Array.from(tempDiv.childNodes).forEach((node) => {
      processNode(node);
    });
    
    return elements.length > 0 ? elements : [htmlString];
  };
  
  const parsedContent = parseHtml(html);
  
  return (
    <span className="sidebar-activity-description">
      {parsedContent}
    </span>
  );
};

interface LayoutProps {
  children: React.ReactNode;
}

interface ChatMessage {
  user: string;
  chat_color: string;
  content: string;
  timestamp: string;
  timestamp_iso?: string;
  profile_url?: string;
  profile_picture_url?: string | null;
}

interface Activity {
  username: string;
  chat_color: string;
  activity_type: string;
  description: string;
  timestamp_ago: string;
  profile_url: string;
}

interface UserOnline {
  id: number;
  display_name: string;
  chat_color: string;
  profile_url: string;
  profile_picture_url?: string | null;
  online: string;
  time_ago: string;
  playing: string;
  activity: string;
  points_tier?: string;
}

interface PollOption {
  value: string;
  percentage: number;
}

interface Poll {
  id: number;
  question: string;
  options: PollOption[];
  total_votes: number;
  user_vote: number | null;
  discussion_link: string;
}

const Layout = ({ children }: LayoutProps) => {
  const [leftSidebarOpen, setLeftSidebarOpen] = useState(window.innerWidth >= 1440);
  const [rightSidebarOpen, setRightSidebarOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(window.innerWidth >= 1440);
  const [leftSidebarPinned, setLeftSidebarPinned] = useState(false);
  const [rightSidebarPinned, setRightSidebarPinned] = useState(false);
  const [isTabletOrDesktop, setIsTabletOrDesktop] = useState(window.innerWidth >= 768);
  const { user, isAuthenticated, logout, loading: authLoading } = useAuth();
  const { doodledumNeedsGuess, boojumbleUnsolved, cluejumUnsolved } = useDailyChallengeAlerts(
    user?.username ?? null,
  );
  const { soloTournamentActive } = useTournamentRegistrationAlerts();
  const { dailyNeedsPlay, uniqueNeedsPlay, timelessNeedsPlay } = useBoardSubmissionAlerts();
  const { run, setRun } = useOnboarding();
  const [stepIndex, setStepIndex] = useState(0);
  const [profilePictureUrl, setProfilePictureUrl] = useState<string | null>(null);
  const [pointsTier, setPointsTier] = useState<string>('white');
  const [crownJewels, setCrownJewels] = useState<string[]>([]);
  const [sceptreJewels, setSceptreJewels] = useState<string[]>([]);
  const [pointsAllTime, setPointsAllTime] = useState(0);
  const [pointsFlashKey, setPointsFlashKey] = useState(0);
  const [pointsFlyers, setPointsFlyers] = useState<Array<{
    id: number;
    delta: number;
    allTime?: number;
    tier?: string;
    startX: number;
    startY: number;
    endX: number;
    endY: number;
  }>>([]);
  const profileAvatarRef = useRef<HTMLSpanElement>(null);
  const pointsFlyerIdRef = useRef(0);

  // Reset step index when tour starts
  useEffect(() => {
    if (run) {
      setStepIndex(0);
    }
  }, [run]);
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  // Chat state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatMessagesContainerRef = useRef<HTMLDivElement>(null);
  const chatPollingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const rightSidebarRef = useRef<HTMLElement>(null);
  const [hasNewChatMessages, setHasNewChatMessages] = useState(false);
  const rightSidebarOpenRef = useRef<boolean>(false);
  const chatLoadedRef = useRef(false);
  const chatLoadInFlightRef = useRef(false);

  // Helper functions for last read time
  const getLastReadTime = (): number | null => {
    const stored = localStorage.getItem('lobbyChatLastReadTime');
    return stored ? parseInt(stored, 10) : null;
  };

  const setLastReadTime = (timestamp: number) => {
    localStorage.setItem('lobbyChatLastReadTime', timestamp.toString());
  };

  // Activities state
  const [activities, setActivities] = useState<Activity[]>([]);

  // Users online state
  const [usersOnline, setUsersOnline] = useState<UserOnline[]>([]);
  const [onlineCount, setOnlineCount] = useState(0);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadForumPosts, setUnreadForumPosts] = useState(0);
  const [guestsOnline, setGuestsOnline] = useState(0);
  const [mobileUsersDropdownOpen, setMobileUsersDropdownOpen] = useState(false);
  const [showPlaymatesOnly, setShowPlaymatesOnly] = useState(false);
  
  // Poll state
  const [poll, setPoll] = useState<Poll | null>(null);
  const [pollModalOpen, setPollModalOpen] = useState(false);
  const [pointsGuideOpen, setPointsGuideOpen] = useState(false);

  useEffect(() => {
    const fetchProfilePicture = async () => {
      if (isAuthenticated && user) {
        try {
          const profile = await authAPI.getProfile(user.username.toLowerCase());
          setProfilePictureUrl(profile.profile_picture_url);
          setPointsTier(profile.points_tier || 'white');
          setCrownJewels(Array.isArray(profile.crown_jewels) ? profile.crown_jewels : []);
          setSceptreJewels(Array.isArray(profile.sceptre_jewels) ? profile.sceptre_jewels : []);
          if (typeof profile.points_all_time === 'number') {
            setPointsAllTime(profile.points_all_time);
          }
        } catch (error) {
          // Profile might not exist yet, use default
          setProfilePictureUrl(null);
        }
        try {
          const me = await pointsAPI.getMe();
          setPointsAllTime(me.all_time || 0);
          if (me.tier) {
            setPointsTier(me.tier);
          }
          if (Array.isArray(me.crown_jewels)) {
            setCrownJewels(me.crown_jewels);
          }
          if (Array.isArray(me.sceptre_jewels)) {
            setSceptreJewels(me.sceptre_jewels);
          }
        } catch {
          // Points endpoint may be unavailable before migrations
        }
      }
    };

    fetchProfilePicture();
    
    // Listen for profile picture updates
    const handleProfilePictureUpdate = (event: Event) => {
      const customEvent = event as CustomEvent<{ profilePictureUrl: string | null }>;
      if (customEvent.detail?.profilePictureUrl !== undefined) {
        setProfilePictureUrl(customEvent.detail.profilePictureUrl);
      } else {
        // If no URL provided, refetch the profile
        fetchProfilePicture();
      }
    };
    
    window.addEventListener('profilePictureUpdated', handleProfilePictureUpdate);
    
    return () => {
      window.removeEventListener('profilePictureUpdated', handleProfilePictureUpdate);
    };
  }, [isAuthenticated, user]);

  useEffect(() => {
    if (!isAuthenticated) {
      setPointsAllTime(0);
      setPointsFlyers([]);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    const handlePointsAwarded = (event: Event) => {
      const points = (event as CustomEvent<PointsPayload>).detail;
      if (!points) {
        return;
      }
      const delta = Math.max(0, Math.floor(Number(points.delta) || 0));
      if (!points.awarded || delta <= 0) {
        if (typeof points.all_time === 'number') {
          setPointsAllTime((prev) => Math.max(prev, points.all_time || 0));
        }
        if (points.tier) {
          setPointsTier(points.tier);
        }
        return;
      }
      const avatar = profileAvatarRef.current?.getBoundingClientRect();
      const endX = avatar ? avatar.left + avatar.width / 2 : window.innerWidth - 36;
      const endY = avatar ? avatar.top + avatar.height / 2 : 35;
      const jitterX = (Math.random() - 0.5) * 48;
      const jitterY = (Math.random() - 0.5) * 28;
      pointsFlyerIdRef.current += 1;
      playSound('pop');
      setPointsFlyers((prev) => [
        ...prev,
        {
          id: pointsFlyerIdRef.current,
          delta,
          allTime: typeof points.all_time === 'number' ? points.all_time : undefined,
          tier: points.tier,
          startX: window.innerWidth / 2 + jitterX,
          startY: Math.min(window.innerHeight * 0.4, window.innerHeight / 2) + jitterY,
          endX,
          endY,
        },
      ]);
    };

    window.addEventListener(POINTS_AWARDED_EVENT, handlePointsAwarded);
    return () => {
      window.removeEventListener(POINTS_AWARDED_EVENT, handlePointsAwarded);
    };
  }, []);

  // Update ref when sidebar state changes
  useEffect(() => {
    rightSidebarOpenRef.current = rightSidebarOpen;
  }, [rightSidebarOpen]);

  // Load chat messages and poll continuously
  useEffect(() => {
    let cancelled = false;

    const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

    const loadChatMessages = async (isInitialLoad = false) => {
      if (chatLoadInFlightRef.current) {
        return chatLoadedRef.current;
      }
      chatLoadInFlightRef.current = true;
      try {
        const data = await lobbyAPI.getChatMessages();
        if (cancelled) {
          return false;
        }
        const messages = data.messages || [];
        chatLoadedRef.current = true;
        setChatMessages(messages);
        
        // Always check for new messages, but only update last read time if sidebar is open
        // Use ref to get current value (not closure value)
        const currentSidebarOpen = rightSidebarOpenRef.current;
        if (currentSidebarOpen) {
          setLastReadTime(Date.now());
          setHasNewChatMessages(false);
        } else {
          // Check if there are new messages
          const lastRead = getLastReadTime();
          if (!lastRead) {
            // No last read time stored yet, set initial baseline
            if (isInitialLoad && messages.length > 0) {
              // Set baseline to the latest message's timestamp (messages are reversed for display, so newest is at the end)
              const latestMessage = messages[messages.length - 1];
              const timestampStr = latestMessage.timestamp_iso;
              if (timestampStr) {
                const messageTime = new Date(timestampStr).getTime();
                if (!isNaN(messageTime)) {
                  setLastReadTime(messageTime);
                } else {
                  setLastReadTime(Date.now());
                }
              } else {
                // timestamp_iso not available, use current time as baseline
                setLastReadTime(Date.now());
              }
            } else if (isInitialLoad) {
              // No messages yet, set to now
              setLastReadTime(Date.now());
            }
            setHasNewChatMessages(false);
          } else if (messages.length > 0) {
            // Messages are reversed for display (oldest first), so the newest is at the end
            const latestMessage = messages[messages.length - 1];
            // Prefer timestamp_iso if available, otherwise skip if only human-readable timestamp exists
            const timestampStr = latestMessage.timestamp_iso;
            if (timestampStr) {
              const messageTime = new Date(timestampStr).getTime();
              if (!isNaN(messageTime)) {
                if (messageTime > lastRead) {
                  setHasNewChatMessages(true);
                } else {
                  setHasNewChatMessages(false);
                }
              } else {
                setHasNewChatMessages(false);
              }
            } else {
              // timestamp_iso not available - skip badge check
              setHasNewChatMessages(false);
            }
          } else {
            setHasNewChatMessages(false);
          }
        }
        return true;
      } catch (error: any) {
        console.error('Error loading chat messages:', error);
        return false;
      } finally {
        chatLoadInFlightRef.current = false;
      }
    };

    const loadChatMessagesWithRetry = async (isInitialLoad = false) => {
      for (let attempt = 0; attempt < 4; attempt++) {
        if (cancelled) {
          return;
        }
        const loaded = await loadChatMessages(isInitialLoad);
        if (loaded) {
          return;
        }
        await wait(500 * (attempt + 1));
      }
    };

    // Initial load
    loadChatMessagesWithRetry(true);

    // Poll for new messages every 5 seconds - always poll regardless of sidebar state
    chatPollingIntervalRef.current = setInterval(async () => {
      try {
        // If the first load failed, keep retrying until messages arrive.
        if (!chatLoadedRef.current) {
          await loadChatMessages(true);
          return;
        }
        const timestampData = await lobbyAPI.getLastMessageTimestamp();
        if (timestampData.new_message === 'yes') {
          // Load messages and check for new ones
          await loadChatMessages(false);
        }
      } catch (error: any) {
        // Silently handle 404s - endpoint may not exist
        if (error?.response?.status !== 404) {
          console.error('Error checking for new messages:', error);
        }
      }
    }, 5000);

    return () => {
      cancelled = true;
      if (chatPollingIntervalRef.current) {
        clearInterval(chatPollingIntervalRef.current);
      }
    };
  }, []); // Empty deps - poll continuously regardless of sidebar state

  // Load activities feed
  useEffect(() => {
    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let activitiesLoaded = false;

    const loadActivities = async () => {
      try {
        const data = await lobbyAPI.getActivitiesFeed();
        if (cancelled) {
          return false;
        }
        const normalize = (html: string) =>
          html
            .replace(/\/minigames\?show_doodles=(true|1)/gi, '/doodledum')
            .replace(/\/minigames/gi, '/doodledum');
        const normalized = (data.activities || []).map((a: Activity) => ({
          ...a,
          description: normalize(a.description || ''),
        }));
        activitiesLoaded = true;
        setActivities(normalized);
        return true;
      } catch (error: any) {
        console.error('Error loading activities:', error);
        return false;
      }
    };

    const scheduleNextLoad = (delayMs: number) => {
      retryTimer = setTimeout(async () => {
        const loaded = await loadActivities();
        if (cancelled) {
          return;
        }
        scheduleNextLoad(loaded || activitiesLoaded ? 600000 : 5000);
      }, delayMs);
    };

    (async () => {
      const loaded = await loadActivities();
      if (cancelled) {
        return;
      }
      scheduleNextLoad(loaded ? 600000 : 2000);
    })();

    return () => {
      cancelled = true;
      if (retryTimer) {
        clearTimeout(retryTimer);
      }
    };
  }, []);

  // Load users online
  useEffect(() => {
    const loadUsersOnline = async () => {
      try {
        // Pass filter preference to backend
        const filterParam = isAuthenticated && showPlaymatesOnly ? 'true' : 'false';
        const data = await lobbyAPI.getUsersOnline(filterParam);
        setUsersOnline(data.users || []);
        setOnlineCount(data.online_count || 0);
      } catch (error: any) {
        // Silently handle 404s - endpoint may not exist
        if (error?.response?.status !== 404) {
          console.error('Error loading users online:', error);
        }
      }
    };

    const loadOnlineCounts = async () => {
      try {
        const data = await lobbyAPI.getNoUsersOnline();
        setOnlineCount(data.no_users_online || 0);
        setGuestsOnline(data.no_guests_online || 0);
      } catch (error: any) {
        // Silently handle 404s - endpoint may not exist
        if (error?.response?.status !== 404) {
          console.error('Error loading online counts:', error);
        }
      }
    };

    loadUsersOnline();
    loadOnlineCounts();
    const userInterval = setInterval(loadUsersOnline, 10000); // Every 10 seconds
    const countInterval = setInterval(loadOnlineCounts, 10000); // Every 10 seconds
    return () => {
      clearInterval(userInterval);
      clearInterval(countInterval);
    };
  }, [isAuthenticated, showPlaymatesOnly]);

  // Load unread forum posts count
  useEffect(() => {
    const loadUnreadForumPosts = async () => {
      if (!isAuthenticated) {
        setUnreadForumPosts(0);
        return;
      }
      try {
        const data = await forumAPI.getUnreadCount();
        setUnreadForumPosts(data.unread_count || 0);
      } catch (error: any) {
        // Silently handle errors
        if (error?.response?.status !== 404) {
          console.error('Error loading unread forum posts:', error);
        }
      }
    };

    loadUnreadForumPosts();
    const interval = setInterval(loadUnreadForumPosts, 30000); // Every 30 seconds
    return () => clearInterval(interval);
  }, [isAuthenticated]);

  // Load playmates filter preference for authenticated users (for filtering online list)
  useEffect(() => {
    const loadPlaymatesFilter = async () => {
      if (!isAuthenticated) {
        setShowPlaymatesOnly(false);
        return;
      }
      try {
        const data = await dashboardAPI.getPlaymatesFilter();
        // Load filter preference from backend
        setShowPlaymatesOnly(data.filter_online_playmates_only || false);
      } catch (error) {
        console.error('Error loading playmates filter', error);
      }
    };
    loadPlaymatesFilter();
    
    // Reload filter preference periodically to sync with dashboard changes
    const interval = setInterval(loadPlaymatesFilter, 5000); // Every 5 seconds
    return () => clearInterval(interval);
  }, [isAuthenticated]);

  // Load poll data (polled so vote state stays in sync)
  useEffect(() => {
    const loadPoll = async () => {
      try {
        const data = await lobbyAPI.getLobbyData();
        setPoll(data.poll || null);
      } catch (error: any) {
        console.error('Error loading poll:', error);
      }
    };
    loadPoll();
    const interval = setInterval(loadPoll, 15000);
    return () => clearInterval(interval);
  }, [isAuthenticated]);

  // Load notifications
  useEffect(() => {
    if (!isAuthenticated) {
      setUnreadNotifications(0);
      return;
    }

    const loadNotifications = async () => {
      try {
        const data = await authAPI.getNotifications();
        setUnreadNotifications(data.unread_count || 0);
      } catch (error: any) {
        // Silently handle errors
        console.error('Error loading notifications:', error);
      }
    };

    loadNotifications();
    const interval = setInterval(loadNotifications, 30000); // Every 30 seconds
    return () => clearInterval(interval);
  }, [isAuthenticated]);

  const handleNotificationClick = async () => {
    if (!isAuthenticated) return;
    
    const newShowState = !showNotifications;
    setShowNotifications(newShowState);
  };

  const handleNotificationsRead = async () => {
    // Mark notifications as read when closing the dropdown
    try {
      await authAPI.markNotificationsRead();
      setUnreadNotifications(0);
    } catch (error: any) {
      console.error('Error marking notifications as read:', error);
    }
  };

  const handlePollVote = async (optionNo: number) => {
    if (!isAuthenticated) {
      toast.error('You must be logged in to vote');
      return;
    }

    // Check if user already voted for this option
    if (poll?.user_vote === optionNo) {
      toast.info('You have already voted for this option');
      return;
    }

    try {
      const previousVote = poll?.user_vote;
      const data = await lobbyAPI.votePoll(optionNo);
      
      // Reload poll data to get updated user_vote and ensure we have the latest state
      const pollData = await lobbyAPI.getLobbyData();
      const updatedPoll = pollData.poll;
      
      if (updatedPoll) {
        setPoll({
          ...updatedPoll,
          options: data.poll_options,
          total_votes: data.total_votes,
        });
        
        // Only show success if the vote actually changed
        if (updatedPoll.user_vote !== previousVote) {
          toast.success('Vote recorded!');
        } else {
          toast.info('You have already voted on this poll');
        }
      } else {
        // Fallback: update with what we got from vote response
        setPoll({
          ...poll!,
          options: data.poll_options,
          total_votes: data.total_votes,
        });
        toast.success('Vote recorded!');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to vote');
    }
  };

  const shouldAutoScrollRef = useRef<boolean>(false);
  const prevChatMessageCountRef = useRef<number>(0);

  const scrollChatToBottom = () => {
    if (chatMessagesContainerRef.current) {
      chatMessagesContainerRef.current.scrollTop = chatMessagesContainerRef.current.scrollHeight;
    }
  };

  // Scroll to bottom when sidebar opens
  useEffect(() => {
    if (rightSidebarOpen) {
      shouldAutoScrollRef.current = true;
      const timeoutId = setTimeout(scrollChatToBottom, 100);
      return () => clearTimeout(timeoutId);
    }
    shouldAutoScrollRef.current = false;
    prevChatMessageCountRef.current = chatMessages.length;
  }, [rightSidebarOpen]);

  // Disable auto-scroll when user scrolls up; re-enable when they return to bottom
  useEffect(() => {
    const container = chatMessagesContainerRef.current;
    if (!container || !rightSidebarOpen) return;

    const handleScroll = () => {
      const isAtBottom =
        container.scrollTop + container.clientHeight >= container.scrollHeight - 10;
      shouldAutoScrollRef.current = isAtBottom;
    };

    container.addEventListener('scroll', handleScroll);
    return () => container.removeEventListener('scroll', handleScroll);
  }, [rightSidebarOpen]);

  // Auto-scroll only when new messages arrive and user is already at the bottom
  useEffect(() => {
    if (!rightSidebarOpen) {
      prevChatMessageCountRef.current = chatMessages.length;
      return;
    }

    const countIncreased = chatMessages.length > prevChatMessageCountRef.current;
    prevChatMessageCountRef.current = chatMessages.length;

    if (shouldAutoScrollRef.current && countIncreased) {
      scrollChatToBottom();
    }
  }, [chatMessages, rightSidebarOpen]);

  // Update last read time when right sidebar opens
  useEffect(() => {
    if (rightSidebarOpen) {
      setLastReadTime(Date.now());
      setHasNewChatMessages(false);
    }
  }, [rightSidebarOpen]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !isAuthenticated) return;

    try {
      await lobbyAPI.sendChatMessage(newMessage.trim());
      setNewMessage('');
      // Reload messages
      const data = await lobbyAPI.getChatMessages();
      setChatMessages(data.messages || []);
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to send message');
    }
  };

  useEffect(() => {
    const handleResize = () => {
      const desktop = window.innerWidth >= 1440;
      const tabletOrDesktop = window.innerWidth >= 768;
      setIsDesktop(desktop);
      setIsTabletOrDesktop(tabletOrDesktop);
      
      // On very large screens, automatically unpin sidebars (they don't need pinning)
      if (desktop) {
        setLeftSidebarPinned(false);
        setRightSidebarPinned(false);
      }
    };

    // Set initial state based on screen size
    if (window.innerWidth >= 1440) {
      setLeftSidebarOpen(true);
      setIsDesktop(true);
    } else {
      setLeftSidebarOpen(false);
      setIsDesktop(false);
    }
    setIsTabletOrDesktop(window.innerWidth >= 768);

    // Listen for resize to update isDesktop state
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // On mobile: close one sidebar when the other opens
  const handleLeftSidebarToggle = () => {
    const isMobile = !isTabletOrDesktop;
    if (isMobile && rightSidebarOpen) {
      setRightSidebarOpen(false);
      setRightSidebarPinned(false);
    }
    // If closing, automatically unpin
    if (leftSidebarOpen) {
      setLeftSidebarPinned(false);
    }
    setLeftSidebarOpen(!leftSidebarOpen);
  };

  const handleRightSidebarToggle = () => {
    const isMobile = !isTabletOrDesktop;
    if (isMobile && leftSidebarOpen) {
      setLeftSidebarOpen(false);
      setLeftSidebarPinned(false);
    }
    // If closing, automatically unpin
    if (rightSidebarOpen) {
      setRightSidebarPinned(false);
    }
    setRightSidebarOpen(!rightSidebarOpen);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Backend already filters and sorts correctly based on filter_playmates_only parameter
  // Just use the users returned from the backend (already limited to 20)
  const filteredUsers = usersOnline;

  // Onboarding steps
  const baseSteps: Step[] = [
    {
      target: 'body',
      content: 'Welcome to Boojum Games. Let’s take a look around together.',
      placement: 'center',
      disableBeacon: true,
    },
    {
      target: '[data-onboarding="navigation-menu"]',
      content: 'This is the main navigation menu. Use it for live games, open play, saved boards, and more.',
      placement: 'right',
    },
    {
      target: '[data-onboarding="live-games"]',
      content: 'Live Games shows our game rooms, where you can join other players in realtime, compete for a place on the scoreboards, or simply play for fun!',
      placement: 'right',
      disableScrolling: false,
    },
    {
      target: '[data-onboarding="topbar-shortcuts"]',
      content: 'The top bar links to daily boards, timeless boards, mini-games, doodles, and tournaments. Icons light up when something needs your attention.',
      placement: 'bottom',
      disableScrolling: false,
    },
  ];

  const notificationStep: Step = {
    target: '[data-onboarding="notifications"]',
    content: 'Check your notifications here to stay updated on site activity, tournament info, messages and boards that have been sent your way.',
    placement: 'bottom',
    disableScrolling: false,
  };

  const remainingSteps: Step[] = [
    {
      target: '[data-onboarding="profile-menu"]',
      content: 'Click here to open the right sidebar where you can chat with other players and see what Activities everyone has been up to! From here, you can also access your Dashboard and profile.',
      placement: 'left',
      disableScrolling: false,
    },
    {
      target: '[data-onboarding="lobby-chat"]',
      content: 'This is the lobby Chatterbox where you can speak with other players and leave them messages. You need to be logged in to send messages.',
      placement: 'left',
      disableScrolling: false,
    },
    {
      target: '[data-onboarding="dashboard-link"]',
      content: 'Visit your Dashboard to manage your account settings, saved boards and general site preferences.',
      placement: 'left',
      disableScrolling: false,
    },
  ];

  const steps: Step[] = isAuthenticated 
    ? [...baseSteps, notificationStep, ...remainingSteps]
    : [...baseSteps, ...remainingSteps];

  // Handle Joyride callback
  const handleJoyrideCallback = (data: CallBackProps) => {
    const { status, type, index, action } = data;
    
    // When tour starts, ensure we're at step 0
    if (type === 'tour:start') {
      setStepIndex(0);
      return;
    }
    
    if (status === STATUS.FINISHED || status === STATUS.SKIPPED) {
      setRun(false);
      setStepIndex(0);
      return;
    }
    
    // Handle step navigation in controlled mode
    if (type === 'step:after') {
      let newIndex: number;
      
      if (action === 'prev') {
        // For back button, go to previous step
        newIndex = Math.max(0, stepIndex - 1);
      } else if (action === 'next') {
        // For next button, advance
        newIndex = index + 1;
      } else {
        newIndex = index;
      }
      
      // Open left sidebar after navigation menu step (step 1)
      if (newIndex === 1 && !leftSidebarOpen && action === 'next') {
        setLeftSidebarOpen(true);
        // Wait for sidebar to render before showing next steps
        setTimeout(() => {
          setStepIndex(newIndex);
        }, 300);
        return;
      }
      
      // Close left sidebar before top bar shortcuts step
      if (newIndex === 3 && leftSidebarOpen && action === 'next') {
        setLeftSidebarOpen(false);
      }
      
      // Close left sidebar and open right sidebar after profile menu step
      const profileMenuStepIndex = isAuthenticated ? 5 : 4;
      if (newIndex === profileMenuStepIndex && action === 'next') {
        if (leftSidebarOpen) {
          setLeftSidebarOpen(false);
        }
        if (!rightSidebarOpen) {
          setRightSidebarOpen(true);
        }
        // Wait for sidebar to render, then advance to next step
        setTimeout(() => {
          setStepIndex(newIndex);
        }, 600);
        return;
      }
      
      // For other steps, update normally
      setStepIndex(newIndex);
    } else if (type === 'step:before') {
      // Ensure left sidebar is open for live games step
      if (index === 2 && !leftSidebarOpen && action !== 'prev') {
        setLeftSidebarOpen(true);
      }
      
      // Close left sidebar before top bar shortcuts step
      if (index === 3 && leftSidebarOpen && action !== 'prev') {
        setLeftSidebarOpen(false);
      }
      
      // Close left sidebar before showing profile menu step
      const profileMenuStepIndex = isAuthenticated ? 5 : 4;
      if (index === profileMenuStepIndex && leftSidebarOpen && action !== 'prev') {
        setLeftSidebarOpen(false);
      }
    }
  };

  const renderDailyShortcut = () => (
    <Link
      to="/daily-boards"
      className={`topbar-shortcut topbar-shortcut--daily-board${dailyNeedsPlay ? ' topbar-shortcut--active' : ''}`}
      aria-label={dailyNeedsPlay ? "Today's daily board — play now" : 'Everyday Board'}
    >
      <CalendarDays size={20} />
      <span className="topbar-shortcut-label">Every Day</span>
      {dailyNeedsPlay && <span className="topbar-shortcut-badge" />}
    </Link>
  );

  const renderUniqueShortcut = () => (
    <Link
      to="/unique-boards"
      className={`topbar-shortcut topbar-shortcut--unique-board${uniqueNeedsPlay ? ' topbar-shortcut--active' : ''}`}
      aria-label={uniqueNeedsPlay ? "Today's unique board — play now" : 'Unique Board'}
    >
      <Fingerprint size={20} />
      <span className="topbar-shortcut-label">Unique</span>
      {uniqueNeedsPlay && <span className="topbar-shortcut-badge" />}
    </Link>
  );

  const renderTimelessShortcut = () => (
    <Link
      to="/timeless-boards"
      className={`topbar-shortcut topbar-shortcut--timeless-board${timelessNeedsPlay ? ' topbar-shortcut--active' : ''}`}
      aria-label={timelessNeedsPlay ? "Today's timeless board — play now" : 'Timeless Board'}
    >
      <Clock size={20} />
      <span className="topbar-shortcut-label">Timeless</span>
      {timelessNeedsPlay && <span className="topbar-shortcut-badge" />}
    </Link>
  );

  const renderBoojumbleShortcut = () => (
    <Link
      to="/minigames?tab=boojumble"
      className={`topbar-shortcut topbar-shortcut--boojumble${boojumbleUnsolved ? ' topbar-shortcut--active' : ''}`}
      aria-label={boojumbleUnsolved ? 'Unsolved Boojumbles' : 'Boojumbles'}
    >
      <Grid3x3 size={20} />
      <span className="topbar-shortcut-label">Boojumble</span>
      {boojumbleUnsolved && <span className="topbar-shortcut-badge" />}
    </Link>
  );

  const renderCluejumShortcut = () => (
    <Link
      to="/minigames?tab=cluejum"
      className={`topbar-shortcut topbar-shortcut--cluejum${cluejumUnsolved ? ' topbar-shortcut--active' : ''}`}
      aria-label={cluejumUnsolved ? 'Unsolved Cluejum' : 'Cluejum'}
    >
      <Lightbulb size={20} />
      <span className="topbar-shortcut-label">Cluejum</span>
      {cluejumUnsolved && <span className="topbar-shortcut-badge" />}
    </Link>
  );

  const renderDoodleShortcut = () => (
    <Link
      to="/doodledum"
      className={`topbar-shortcut topbar-shortcut--doodle${doodledumNeedsGuess ? ' topbar-shortcut--active' : ''}`}
      aria-label={doodledumNeedsGuess ? 'Unsolved doodle to guess' : 'Doodledum'}
    >
      <Palette size={20} />
      <span className="topbar-shortcut-label">Doodle</span>
      {doodledumNeedsGuess && <span className="topbar-shortcut-badge" />}
    </Link>
  );

  const renderTournamentShortcut = () => (
    <Link
      to="/tournament"
      className={`topbar-shortcut topbar-shortcut--tournament${soloTournamentActive ? ' topbar-shortcut--active' : ''}`}
      aria-label={soloTournamentActive ? 'Tournament needs your attention' : 'Tournament'}
    >
      <Trophy size={20} />
      <span className="topbar-shortcut-label">Tournament</span>
      {soloTournamentActive && <span className="topbar-shortcut-badge" />}
    </Link>
  );

  const renderPointsShortcut = () => (
    <Link
      to="/points?period=weekly"
      className="topbar-shortcut topbar-shortcut--points"
      aria-label="Points"
    >
      <Star size={20} fill="#33c15b" stroke="#33c15b" aria-hidden />
      <span className="topbar-shortcut-label">Points</span>
    </Link>
  );

  const renderMobileShortcuts = () => (
    <>
      {renderDailyShortcut()}
      {renderUniqueShortcut()}
      {renderTimelessShortcut()}
      {renderBoojumbleShortcut()}
      {renderCluejumShortcut()}
      {renderDoodleShortcut()}
    </>
  );

  return (
    <div className="layout-container">
      {/* Top Bar */}
      <nav className="top-bar">
        <div className="top-bar-left">
          <button
            className={`burger-button ${leftSidebarOpen ? 'active' : ''}`}
            onClick={handleLeftSidebarToggle}
            aria-label="Toggle sidebar"
            data-onboarding="navigation-menu"
          >
            <div className="custom-burger-icon">
              <span className="burger-line burger-line-pink"></span>
              <span className="burger-line burger-line-yellow"></span>
              <span className="burger-line burger-line-green"></span>
            </div>
          </button>
          <div className="topbar-shortcuts-group topbar-shortcuts-group--desktop">
            <div className="topbar-shortcut-group">
              {renderDailyShortcut()}
              {renderUniqueShortcut()}
              {renderTimelessShortcut()}
              {renderBoojumbleShortcut()}
              {renderCluejumShortcut()}
            </div>
          </div>
          <div className="topbar-shortcuts-group topbar-shortcuts-group--mobile">
            {renderTournamentShortcut()}
            {renderPointsShortcut()}
          </div>
        </div>
        <div className="top-bar-center topbar-shortcuts-group--desktop">
          <div className="topbar-shortcut-group">
            {renderDoodleShortcut()}
          </div>
        </div>
        <div className="top-bar-right">
          <div
            className="topbar-shortcuts-group topbar-shortcuts-group--desktop"
            data-onboarding="topbar-shortcuts"
          >
            <div className="topbar-shortcut-group">
              {renderTournamentShortcut()}
              {renderPointsShortcut()}
            </div>
          </div>
          <a
            href={DISCORD_INVITE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="discord-link"
            aria-label="Join us on Discord"
            title="Join us on Discord"
          >
            <DiscordIcon size={24} />
          </a>
          {isAuthenticated && (
            <>
              {/* Mobile Users Online Button */}
              <button
                className="mobile-users-button"
                onClick={() => setMobileUsersDropdownOpen(!mobileUsersDropdownOpen)}
                aria-label="Users online"
              >
                <span className="mobile-users-label">Online</span>
                <span className="mobile-users-count">{onlineCount}</span>
              </button>
              <button
                className="notification-button"
                onClick={handleNotificationClick}
                aria-label="Notifications"
                data-onboarding="notifications"
              >
                <Bell size={24} />
                {unreadNotifications > 0 && (
                  <span className="notification-badge" />
                )}
              </button>
              <NotificationDropdown
                isOpen={showNotifications}
                onClose={() => setShowNotifications(false)}
                unreadCount={unreadNotifications}
                onNotificationsRead={handleNotificationsRead}
              />
            </>
          )}
          <div className={`profile-picture-cluster${isAuthenticated ? ' has-points-total' : ''}`}>
            <button
              className="profile-picture-button-top"
              onClick={handleRightSidebarToggle}
              aria-label="Toggle profile menu"
              data-onboarding="profile-menu"
            >
              <span className="profile-picture-avatar-wrap" ref={profileAvatarRef}>
                {isAuthenticated ? (
                  <CrownBadge jewels={crownJewels} size={32}>
                    <PointsStarBadge tier={pointsTier} size={32}>
                      <FrameBadge jewels={sceptreJewels} size={32}>
                        <img
                          src={profilePictureUrl || '/images/default.png'}
                          alt="Profile"
                          className="profile-button-image"
                        />
                      </FrameBadge>
                    </PointsStarBadge>
                  </CrownBadge>
                ) : (
                  <img
                    src="/images/default.png"
                    alt="Guest"
                    className="profile-button-image"
                  />
                )}
                {hasNewChatMessages && (
                  <img src="/images/chat.png" alt="Chat" className="chat-badge" />
                )}
              </span>
            </button>
            {isAuthenticated && (
              <button
                type="button"
                key={pointsFlashKey}
                className={`profile-points-total${pointsFlashKey > 0 ? ' is-flashing' : ''}`}
                onClick={() => setPointsGuideOpen(true)}
                aria-label={`${formatCompactPoints(pointsAllTime)} points. Open points guide`}
                title="How points work"
              >
                {formatCompactPoints(pointsAllTime)}
              </button>
            )}
          </div>
        </div>
      </nav>

      {/* Players Online - Desktop (below top bar) */}
      <div className={`players-online-desktop ${leftSidebarOpen ? 'left-open' : 'left-closed'}`}>
        <div className="players-online-container">
          <div className="players-online-count-label">
            <div>
              <span>Online:</span> <span className="players-online-count-number">{onlineCount}</span>
            </div>
            {guestsOnline > 0 && (
              <div>
                Guests: <span className="players-online-count-number">{guestsOnline}</span>
              </div>
            )}
          </div>
          <div className="players-online-list">
            {filteredUsers.map((user) => (
              <div key={user.id} className="player-online-item">
                <Username
                  username={user.display_name}
                  profileUrl={user.profile_url}
                  chatColor={user.chat_color}
                  className="player-online-name"
                  onClick={() => {
                    if (!isDesktop && !leftSidebarPinned) setLeftSidebarOpen(false);
                  }}
                />
                <div className="player-online-status">
                  {user.online === 'yes' ? (
                    <>
                      <span className="status-dot online-dot"></span>
                      {user.playing ? (
                        <span className="status-text playing-text">{user.playing}</span>
                      ) : (
                        <span className="status-text online-text">{user.activity || 'Online'}</span>
                      )}
                    </>
                  ) : (
                    <>
                      <span className="status-dot offline-dot"></span>
                      <span className="status-text offline-text">Online: {user.time_ago}</span>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Mobile Users Dropdown */}
      {mobileUsersDropdownOpen && (
        <div className="mobile-users-dropdown">
          <div className="mobile-users-dropdown-header">
            <h3>Players Online ({onlineCount})</h3>
            <button
              className="mobile-users-close"
              onClick={() => setMobileUsersDropdownOpen(false)}
              aria-label="Close"
            >
              <X size={20} />
            </button>
          </div>
          <div className="mobile-users-dropdown-list">
            {filteredUsers.map((user) => (
              <div key={user.id} className="player-online-item">
                <Username
                  username={user.display_name}
                  profileUrl={user.profile_url}
                  chatColor={user.chat_color}
                  className="player-online-name"
                  onClick={() => setMobileUsersDropdownOpen(false)}
                />
                <div className="player-online-status">
                  {user.online === 'yes' ? (
                    <>
                      <span className="status-dot online-dot"></span>
                      {user.playing ? (
                        <span className="status-text playing-text">{user.playing}</span>
                      ) : (
                        <span className="status-text online-text">{user.activity || 'Online'}</span>
                      )}
                    </>
                  ) : (
                    <>
                      <span className="status-dot offline-dot"></span>
                      <span className="status-text offline-text">Online: {user.time_ago}</span>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Left Sidebar */}
      <aside className={`left-sidebar ${leftSidebarOpen ? 'open' : 'closed'} ${leftSidebarPinned ? 'pinned' : ''}`}>
        <nav className="sidebar-nav">
          <div className="nav-section">
            <div className="nav-link-with-pin">
              <Link
                to="/lobby"
                className={`nav-link nav-link-large ${location.pathname.startsWith('/lobby') ? 'active' : ''}`}
                onClick={() => {
                  if (!isDesktop && !leftSidebarPinned) setLeftSidebarOpen(false);
                }}
                data-onboarding="live-games"
              >
                {leftSidebarOpen && <span>Live Games</span>}
              </Link>
              {isTabletOrDesktop && (
                <button
                  className="sidebar-pin-button-inline"
                  onClick={() => {
                    const newPinnedState = !leftSidebarPinned;
                    setLeftSidebarPinned(newPinnedState);
                    if (newPinnedState && !leftSidebarOpen) {
                      setLeftSidebarOpen(true);
                    }
                  }}
                  aria-label={leftSidebarPinned ? 'Unpin sidebar' : 'Pin sidebar'}
                  title={leftSidebarPinned ? 'Unpin sidebar' : 'Pin sidebar'}
                >
                  {leftSidebarPinned ? <PinOff size={18} /> : <Pin size={18} />}
                </button>
              )}
            </div>
            {isAuthenticated ? (
              <Link
                to="/open-play"
                className={`nav-link ${location.pathname.startsWith('/open-play') ? 'active' : ''}`}
                onClick={() => {
                  if (!isDesktop && !leftSidebarPinned) setLeftSidebarOpen(false);
                }}
              >
                {leftSidebarOpen && <span>Open Play</span>}
              </Link>
            ) : (
              <span className="nav-link nav-link-locked" aria-disabled="true">
                {leftSidebarOpen && <span>Open Play</span>}
              </span>
            )}
            {isAuthenticated && (
              <Link
                to="/saved-boards"
                className={`nav-link ${location.pathname.startsWith('/saved-boards') && !location.pathname.startsWith('/saved-boards/play') ? 'active' : ''}`}
                onClick={() => {
                  if (!isDesktop && !leftSidebarPinned) setLeftSidebarOpen(false);
                }}
              >
                {leftSidebarOpen && <span>Saved Boards</span>}
              </Link>
            )}
          </div>
          <div
            className={`nav-section nav-section-premium${user?.is_premium ? '' : ' nav-section-premium-locked'}`}
          >
            {leftSidebarOpen && <div className="nav-section-title">Premium</div>}
            <div className="nav-links-grid">
              {user?.is_premium ? (
                <Link
                  to="/daily-boards/archive"
                  className={`nav-link ${location.pathname.startsWith('/daily-boards/archive') ? 'active' : ''}`}
                  onClick={() => {
                    if (!isDesktop && !leftSidebarPinned) setLeftSidebarOpen(false);
                  }}
                >
                  {leftSidebarOpen && <span>Daily Board Archive</span>}
                </Link>
              ) : (
                <span className="nav-link nav-link-premium-disabled" aria-disabled="true">
                  {leftSidebarOpen && <span>Daily Board Archive</span>}
                </span>
              )}
              {user?.is_premium ? (
                <Link
                  to="/unique-boards/archive"
                  className={`nav-link ${location.pathname.startsWith('/unique-boards/archive') ? 'active' : ''}`}
                  onClick={() => {
                    if (!isDesktop && !leftSidebarPinned) setLeftSidebarOpen(false);
                  }}
                >
                  {leftSidebarOpen && <span>Unique Board Archive</span>}
                </Link>
              ) : (
                <span className="nav-link nav-link-premium-disabled" aria-disabled="true">
                  {leftSidebarOpen && <span>Unique Board Archive</span>}
                </span>
              )}
              {user?.is_premium ? (
                <Link
                  to="/timeless-boards/archive?level=10"
                  className={`nav-link ${location.pathname.startsWith('/timeless-boards/archive') ? 'active' : ''}`}
                  onClick={() => {
                    if (!isDesktop && !leftSidebarPinned) setLeftSidebarOpen(false);
                  }}
                >
                  {leftSidebarOpen && <span>Timeless Board Archive</span>}
                </Link>
              ) : (
                <span className="nav-link nav-link-premium-disabled" aria-disabled="true">
                  {leftSidebarOpen && <span>Timeless Board Archive</span>}
                </span>
              )}
              {user?.is_premium ? (
                <Link
                  to="/minigames?archive=true"
                  className={`nav-link ${searchParams.get('archive') === 'true' ? 'active' : ''}`}
                  onClick={() => {
                    if (!isDesktop && !leftSidebarPinned) setLeftSidebarOpen(false);
                  }}
                >
                  {leftSidebarOpen && <span>Minigames Archive</span>}
                </Link>
              ) : (
                <span className="nav-link nav-link-premium-disabled" aria-disabled="true">
                  {leftSidebarOpen && <span>Minigames Archive</span>}
                </span>
              )}
              {user?.is_premium ? (
                <Link
                  to="/custom-room"
                  className={`nav-link ${location.pathname === '/custom-room' ? 'active' : ''}`}
                  onClick={() => {
                    if (!isDesktop && !leftSidebarPinned) setLeftSidebarOpen(false);
                  }}
                >
                  {leftSidebarOpen && <span>Create Custom Room</span>}
                </Link>
              ) : (
                <span className="nav-link nav-link-premium-disabled" aria-disabled="true">
                  {leftSidebarOpen && <span>Create Custom Room</span>}
                </span>
              )}
            </div>
          </div>
          <div className="nav-section">
            {leftSidebarOpen && <div className="nav-section-title">More</div>}
            <Link
              to="/leaderboards"
              className={`nav-link ${location.pathname.startsWith('/leaderboards') ? 'active' : ''}`}
              onClick={() => {
                if (!isDesktop && !leftSidebarPinned) setLeftSidebarOpen(false);
              }}
            >
              {leftSidebarOpen && <span>High Scores</span>}
            </Link>
            <Link
              to="/points"
              className={`nav-link ${location.pathname.startsWith('/points') ? 'active' : ''}`}
              onClick={() => {
                if (!isDesktop && !leftSidebarPinned) setLeftSidebarOpen(false);
              }}
            >
              {leftSidebarOpen && <span>Points</span>}
            </Link>
            <Link
              to="/forum"
              className={`nav-link ${location.pathname.startsWith('/forum') ? 'active' : ''}`}
              onClick={async () => {
                if (!isDesktop && !leftSidebarPinned) setLeftSidebarOpen(false);
                // Refresh unread count when navigating to forum
                if (isAuthenticated) {
                  try {
                    const data = await forumAPI.getUnreadCount();
                    setUnreadForumPosts(data.unread_count || 0);
                  } catch (error) {
                    // Silently handle errors
                  }
                }
              }}
            >
              {leftSidebarOpen && (
                <span style={{ position: 'relative' }}>
                  Forum
                  {unreadForumPosts > 0 && (
                    <span className="forum-badge">{unreadForumPosts}</span>
                  )}
                </span>
              )}
            </Link>
            {!authLoading && user?.is_superuser && (
              <Link
                to="/admin"
                className={`nav-link ${location.pathname.startsWith('/admin') ? 'active' : ''}`}
                onClick={() => {
                  if (!isDesktop && !leftSidebarPinned) setLeftSidebarOpen(false);
                }}
              >
                {leftSidebarOpen && <span>Admin</span>}
              </Link>
            )}
          </div>
        </nav>
      </aside>

      {/* Main Content */}
      <main className={`main-content ${leftSidebarOpen ? 'left-open' : 'left-closed'}`}>
        {children}
      </main>

      {/* Right Sidebar */}
      <aside 
        ref={rightSidebarRef}
        className={`right-sidebar ${rightSidebarOpen ? 'open' : 'closed'} ${rightSidebarPinned ? 'pinned' : ''}`}
      >
        <nav className="sidebar-nav">
          {/* Dashboard, Profile, and Login/Logout links */}
          <div className="nav-links-grid">
            <Link
              to="/dashboard"
              className={`nav-link ${location.pathname.startsWith('/dashboard') ? 'active' : ''}`}
              onClick={() => {
                if (!rightSidebarPinned) setRightSidebarOpen(false);
              }}
              data-onboarding="dashboard-link"
            >
              <span>Dashboard</span>
            </Link>
            {isAuthenticated ? (
              <Link
                to={`/profile/${user?.username.toLowerCase()}`}
                className={`nav-link ${location.pathname.startsWith('/profile') ? 'active' : ''}`}
                onClick={() => {
                  if (!rightSidebarPinned) setRightSidebarOpen(false);
                }}
              >
                <span>Profile</span>
              </Link>
            ) : (
              <span className="nav-link nav-link-locked" aria-disabled="true">
                <span>Profile</span>
              </span>
            )}
            {isAuthenticated ? (
              <button
                className="nav-link logout-link"
                onClick={handleLogout}
              >
                <span>Logout</span>
              </button>
            ) : (
              <Link
                to="/login"
                className="nav-link"
                onClick={() => {
                  if (!rightSidebarPinned) setRightSidebarOpen(false);
                }}
              >
                <span>Login</span>
              </Link>
            )}
          </div>
        </nav>
        {/* Lobby Chat */}
        <div className="sidebar-chat" data-onboarding="lobby-chat">
          <div className="sidebar-chat-header">
            <h3 className="sidebar-section-title">Lobby Chat</h3>
            {isTabletOrDesktop && (
              <button
                className="sidebar-pin-button-inline"
                onClick={() => {
                  const newPinnedState = !rightSidebarPinned;
                  setRightSidebarPinned(newPinnedState);
                  // If pinning, ensure sidebar is open
                  if (newPinnedState && !rightSidebarOpen) {
                    setRightSidebarOpen(true);
                  }
                }}
                aria-label={rightSidebarPinned ? 'Unpin sidebar' : 'Pin sidebar'}
                title={rightSidebarPinned ? 'Unpin sidebar' : 'Pin sidebar'}
              >
                {rightSidebarPinned ? <PinOff size={18} /> : <Pin size={18} />}
              </button>
            )}
          </div>
          <div className="sidebar-chat-messages" id="sidebar-messages" ref={chatMessagesContainerRef}>
            {chatMessages.map((msg, idx) => {
              // Special handling for TheHerald messages
              if (msg.user === "TheHerald") {
                return (
                  <div key={idx} className="sidebar-chat-message">
                    <em style={{ color: '#71bbe9' }}>{msg.content}</em>
                    <br />
                    <em style={{ color: 'grey' }}>{msg.timestamp}</em>
                  </div>
                );
              }

              if (msg.user && isUserBlocked(msg.user)) {
                return null;
              }
              
              // Regular chat messages
              return (
                <div key={idx} className="sidebar-chat-message">
                  <Username
                    username={msg.user}
                    profileUrl={msg.profile_url}
                    chatColor={msg.chat_color}
                    className="sidebar-chat-user"
                  />
                  <span className="sidebar-chat-content">{msg.content}</span>
                  <span className="sidebar-chat-timestamp">{msg.timestamp}</span>
                  {msg.user ? (
                    <ReportContentButton
                      contentType="chat"
                      reportedUsername={msg.user}
                      snippet={msg.content}
                    />
                  ) : null}
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
          <form onSubmit={handleSendMessage} className="sidebar-chat-input-form">
            <textarea
              className="sidebar-chat-input"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder={isAuthenticated ? "Let people know you're here" : "You need to be logged in to chat"}
              disabled={!isAuthenticated}
              rows={3}
            />
            {isAuthenticated && (
              <button type="submit" className="sidebar-chat-send-button">
                Send
              </button>
            )}
          </form>
        </div>
        {/* Activities Feed */}
        <div className="sidebar-activities">
          <h3 className="sidebar-section-title">Activities</h3>
          <div className="sidebar-activities-feed">
            {activities.length > 0 ? (
              <ul className="sidebar-activities-list">
                {activities.map((activity, idx) => (
                  <li key={idx} className="sidebar-activity-item">
                    <strong>
                      <Username
                        username={activity.username}
                        profileUrl={activity.profile_url}
                        chatColor={activity.chat_color}
                        className="sidebar-activity-username"
                        onClick={() => {
                          if (!isDesktop && !rightSidebarPinned) setRightSidebarOpen(false);
                        }}
                      />
                    </strong>
                    <ActivityDescription 
                      html={activity.description}
                      onLinkClick={() => {
                        if (!isDesktop && !rightSidebarPinned) setRightSidebarOpen(false);
                      }}
                    />
                    <br />
                    <small className="sidebar-activity-timestamp">{activity.timestamp_ago}</small>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="sidebar-no-activities">No recent activities</p>
            )}
          </div>
        </div>
      </aside>

      {/* Overlay - only show when sidebars are not pinned */}
      {(((!isDesktop && leftSidebarOpen && !leftSidebarPinned) || (rightSidebarOpen && !rightSidebarPinned) || mobileUsersDropdownOpen)) && (
        <div
          className="sidebar-overlay"
          onClick={() => {
            // Only close sidebars if they're not pinned
            if (!isDesktop && !leftSidebarPinned) {
              setLeftSidebarOpen(false);
            }
            if (!rightSidebarPinned) {
              setRightSidebarOpen(false);
            }
            setMobileUsersDropdownOpen(false);
          }}
        />
      )}

      {/* Mobile bottom bar — board and minigame shortcuts */}
      <nav className="mobile-bottom-bar" aria-label="Quick links">
        <div className="mobile-bottom-bar-inner">
          {renderMobileShortcuts()}
        </div>
      </nav>

      {/* Poll Modal */}
      <PollModal
        poll={poll}
        isOpen={pollModalOpen}
        onClose={() => setPollModalOpen(false)}
        onVote={handlePollVote}
        isAuthenticated={isAuthenticated}
      />
      <PointsGuideModal
        isOpen={pointsGuideOpen}
        onClose={() => setPointsGuideOpen(false)}
      />

      {/* Onboarding Tour */}
      <Joyride
        steps={steps}
        run={run}
        stepIndex={stepIndex}
        continuous
        showProgress
        showSkipButton
        callback={handleJoyrideCallback}
        scrollDuration={600}
        scrollOffset={20}
        scrollToFirstStep={false}
        styles={{
          options: {
            primaryColor: '#fbbf24', // yellow-400
            zIndex: 10000,
          },
          tooltip: {
            borderRadius: 8,
          },
          buttonNext: {
            backgroundColor: '#fbbf24',
            color: '#000',
            fontSize: '14px',
            padding: '8px 16px',
          },
          buttonBack: {
            color: '#fbbf24',
            marginRight: '10px',
          },
          buttonSkip: {
            color: '#9ca3af',
          },
        }}
        locale={{
          back: 'Back',
          close: 'Close',
          last: 'Finish',
          next: 'Next',
          skip: 'Skip tour',
        }}
      />
      {pointsFlyers.length > 0 &&
        createPortal(
          <div className="points-flyers-layer" aria-hidden="true">
            {pointsFlyers.map((flyer) => (
              <span
                key={flyer.id}
                className="points-flyer"
                style={{
                  left: flyer.startX,
                  top: flyer.startY,
                  ['--dx' as string]: `${flyer.endX - flyer.startX}px`,
                  ['--dy' as string]: `${flyer.endY - flyer.startY}px`,
                }}
                onAnimationEnd={() => {
                  setPointsFlyers((prev) => prev.filter((item) => item.id !== flyer.id));
                  setPointsAllTime((prev) => {
                    if (typeof flyer.allTime === 'number') {
                      return Math.max(prev, flyer.allTime);
                    }
                    return prev + flyer.delta;
                  });
                  if (flyer.tier) {
                    setPointsTier(flyer.tier);
                  }
                  setPointsFlashKey((key) => key + 1);
                }}
              >
                +{flyer.delta}
              </span>
            ))}
          </div>,
          document.body,
        )}
    </div>
  );
};

export default Layout;

