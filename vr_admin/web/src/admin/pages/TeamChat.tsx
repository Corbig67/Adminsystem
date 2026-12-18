import { Avatar } from '../../components/Avatar'
import { useEffect, useRef, useState } from 'react'
import { req } from '../../lib/nui'
import { t } from '../../lib/i18n'
import { time, u } from '../../lib/format'
import { Icon } from '../../components/Icon'
import { Empty, useFeedback } from '../../components/Feedback'
import { useTeamHistory } from '../../lib/teamchat'

export function TeamChat() {
  const fb = useFeedback()
  const history = useTeamHistory()
  const [msg, setMsg] = useState('')
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { if (ref.current) ref.current.scrollTop = ref.current.scrollHeight }, [history.length])
  const send = () => { const v = msg.trim(); if (!v) return; setMsg(''); req('teamchat', { msg: v }).catch(fb.fail) }
  return (
    <div className="tc-page">
      <div className="thread" ref={ref}>
        {history.length ? history.map((m, i) => (
          <div className="tc-msg" key={i}><time>{time(m.time)}</time><Avatar src={m.avatar} name={m.name} size="xs" /><span className="rank" style={{ color: m.color }}>{m.rank}</span> <b>{m.name}</b>: {m.msg}</div>
        )) : <Empty text={t('tc_empty')} icon="chat" />}
      </div>
      <div className="reply" style={{ padding: `${u(12)} 0 0`, border: 0 }}>
        <input className="input" maxLength={300} placeholder={t('tc_placeholder')} value={msg} onChange={(e) => setMsg(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') send() }} autoFocus />
        <button className="btn primary" onClick={send}><Icon name="send" />{t('send')}</button>
      </div>
    </div>
  )
}
