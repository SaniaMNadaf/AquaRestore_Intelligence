import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  api,
  apiErrorMessage,
  type RestorationActivity,
  type RestorationPayload,
  type WaterBody,
} from '../api/client'
import { useAuth } from '../auth/useAuth'

const emptyForm = (): Omit<RestorationPayload, 'water_body_id'> => ({
  activity_type: '',
  description: '',
  start_date: '',
  end_date: null,
  status: 'planned',
  evidence_file: null,
})

function RestorationPage() {
  const { user } = useAuth()
  const [waterBodies, setWaterBodies] = useState<WaterBody[]>([])
  const [activities, setActivities] = useState<RestorationActivity[]>([])
  const [waterBodyId, setWaterBodyId] = useState<number | null>(null)
  const [editing, setEditing] = useState<RestorationActivity | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [loading, setLoading] = useState(() => Boolean(user))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const canManage =
    user?.role === 'admin' || user?.role === 'restoration_official'

  useEffect(() => {
    if (!user) return
    let active = true
    Promise.all([
      api.get<WaterBody[]>('/water-bodies/'),
      api.get<RestorationActivity[]>('/restoration-activities/'),
    ])
      .then(([waterBodyResponse, activityResponse]) => {
        if (!active) return
        const bodies = waterBodyResponse.data
        const dalavai = bodies.find((body) =>
          body.name.toLowerCase().includes('dalavai'),
        )
        setWaterBodies(bodies)
        setWaterBodyId(dalavai?.id ?? bodies[0]?.id ?? null)
        setActivities(activityResponse.data)
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            apiErrorMessage(loadError, 'Could not load restoration records.'),
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [user])

  const visibleActivities = activities.filter(
    (activity) => activity.water_body_id === waterBodyId,
  )

  const resetForm = () => {
    setEditing(null)
    setForm(emptyForm())
  }

  const refresh = async () => {
    if (waterBodyId === null) return
    const { data } = await api.get<RestorationActivity[]>(
      '/restoration-activities/',
      { params: { water_body_id: waterBodyId } },
    )
    setActivities((current) => [
      ...current.filter((activity) => activity.water_body_id !== waterBodyId),
      ...data,
    ])
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (waterBodyId === null) return
    setSaving(true)
    setError(null)
    const payload: RestorationPayload = {
      ...form,
      water_body_id: waterBodyId,
    }
    try {
      if (editing) {
        await api.put(`/restoration-activities/${editing.id}`, payload)
      } else {
        await api.post('/restoration-activities/', payload)
      }
      await refresh()
      resetForm()
    } catch (saveError) {
      setError(
        apiErrorMessage(saveError, 'Could not save the restoration record.'),
      )
    } finally {
      setSaving(false)
    }
  }

  if (!user) {
    return (
      <section className="workspace-page">
        <div className="workspace-shell">
          <p className="workspace-eyebrow">RESTORATION RECORDS</p>
          <h1>Sign in to view documented activities</h1>
          <p className="workspace-intro">
            Restoration records are retrieved from the authenticated API. No
            local or illustrative activities are shown.
          </p>
          <Link className="workspace-action-link" to="/sign-in">
            Sign in
          </Link>
        </div>
      </section>
    )
  }

  return (
    <section className="workspace-page">
      <div className="workspace-shell">
        <p className="workspace-eyebrow">DALAVAI LAKE · RESTORATION TRACKING</p>
        <h1>Documented activities</h1>
        <p className="workspace-intro">
          Records shown here come from the configured backend. Their presence
          does not establish environmental improvement or causality.
        </p>

        <div className="workspace-toolbar">
          <label>
            Water body
            <select
              onChange={(event) => setWaterBodyId(Number(event.target.value))}
              value={waterBodyId ?? ''}
            >
              {waterBodies.map((body) => (
                <option key={body.id} value={body.id}>
                  {body.name} · {body.location}
                </option>
              ))}
            </select>
          </label>
          <span className="workspace-role">
            {user.name} · {user.role}
          </span>
        </div>

        {error && (
          <p className="workspace-message is-error" role="alert">
            {error}
          </p>
        )}
        {loading ? (
          <p role="status">Loading restoration records…</p>
        ) : visibleActivities.length === 0 ? (
          <p className="workspace-empty">
            No restoration records are available for this water body.
          </p>
        ) : (
          <div className="workspace-table-wrap">
            <table className="workspace-table">
              <thead>
                <tr>
                  <th scope="col">Activity</th>
                  <th scope="col">Dates</th>
                  <th scope="col">Status</th>
                  <th scope="col">Description</th>
                  {canManage && <th scope="col">Edit</th>}
                </tr>
              </thead>
              <tbody>
                {visibleActivities.map((activity) => (
                  <tr key={activity.id}>
                    <td>{activity.activity_type}</td>
                    <td>
                      {activity.start_date} – {activity.end_date ?? 'ongoing'}
                    </td>
                    <td>{activity.status}</td>
                    <td>{activity.description}</td>
                    {canManage && (
                      <td>
                        <button
                          className="workspace-inline-button"
                          onClick={() => {
                            setEditing(activity)
                            setForm({
                              activity_type: activity.activity_type,
                              description: activity.description,
                              start_date: activity.start_date,
                              end_date: activity.end_date,
                              status: activity.status,
                              evidence_file: activity.evidence_file,
                            })
                          }}
                          type="button"
                        >
                          Edit
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {canManage ? (
          <section className="workspace-section">
            <h2>{editing ? 'Update activity' : 'Record an activity'}</h2>
            <form className="workspace-form" onSubmit={submit}>
              <label>
                Activity type
                <input
                  maxLength={100}
                  minLength={2}
                  onChange={(event) =>
                    setForm({ ...form, activity_type: event.target.value })
                  }
                  required
                  value={form.activity_type}
                />
              </label>
              <label>
                Description
                <textarea
                  minLength={5}
                  onChange={(event) =>
                    setForm({ ...form, description: event.target.value })
                  }
                  required
                  rows={3}
                  value={form.description}
                />
              </label>
              <label>
                Start date
                <input
                  onChange={(event) =>
                    setForm({ ...form, start_date: event.target.value })
                  }
                  required
                  type="date"
                  value={form.start_date}
                />
              </label>
              <label>
                End date
                <input
                  onChange={(event) =>
                    setForm({
                      ...form,
                      end_date: event.target.value || null,
                    })
                  }
                  type="date"
                  value={form.end_date ?? ''}
                />
              </label>
              <label>
                Status
                <select
                  onChange={(event) =>
                    setForm({
                      ...form,
                      status: event.target
                        .value as RestorationPayload['status'],
                    })
                  }
                  value={form.status}
                >
                  <option value="planned">Planned</option>
                  <option value="ongoing">Ongoing</option>
                  <option value="completed">Completed</option>
                </select>
              </label>
              <label>
                Evidence reference (optional)
                <input
                  maxLength={500}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      evidence_file: event.target.value || null,
                    })
                  }
                  value={form.evidence_file ?? ''}
                />
              </label>
              <div className="workspace-form-actions">
                <button
                  className="workspace-action"
                  disabled={saving || waterBodyId === null}
                  type="submit"
                >
                  {saving
                    ? 'Saving…'
                    : editing
                      ? 'Save changes'
                      : 'Record activity'}
                </button>
                {editing && (
                  <button
                    className="workspace-secondary-action"
                    onClick={resetForm}
                    type="button"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </section>
        ) : (
          <p className="workspace-empty">
            Your role is read-only for restoration activities.
          </p>
        )}
      </div>
    </section>
  )
}

export default RestorationPage
