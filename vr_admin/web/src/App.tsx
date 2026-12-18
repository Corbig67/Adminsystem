import { FeedbackProvider } from './components/Feedback'
import { AdminApp } from './admin/AdminApp'
import { TicketWindow } from './player/TicketWindow'
import { WarnScreen } from './player/WarnScreen'
import { TeamFeed } from './player/TeamFeed'
import { DevBar } from './mock'

export function App() {
  return (
    <FeedbackProvider>
      <AdminApp />
      <TicketWindow />
      <WarnScreen />
      <TeamFeed />
      <DevBar />
    </FeedbackProvider>
  )
}
