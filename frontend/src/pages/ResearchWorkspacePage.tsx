import { useEffect, useState, type FormEvent } from 'react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import {
  api,
  apiErrorMessage,
  type Observation,
  type ObservationPayload,
  type ObservationSource,
  type RestorationActivity,
  type WaterBody,
} from '../api/client'
import { useAuth } from '../auth/useAuth'

const parameters = [
  'pH',
  'DO',
  'BOD',
  'COD',
  'temperature',
  'turbidity',
  'TDS',
  'coliform',
]
const sourceTypes: ObservationSource[] = [
  'laboratory',
  'field_measurement',
  'satellite_derived',
  'other',
]
const units: Record<string, string[]> = {
  pH: ['pH'],
  DO: ['mg/L', 'g/m³'],
  BOD: ['mg/L', 'g/m³'],
  COD: ['mg/L', 'g/m³'],
  temperature: ['°C', '°F'],
  turbidity: ['NTU'],
  TDS: ['mg/L', 'g/m³'],
  coliform: ['CFU/100 mL', 'MPN/100 mL'],
}

type WorkspaceTab = 'observations' | 'analysis' | 'comparison'

type AnalysisGroup = {
  source_type: ObservationSource
  unit: string
  sampling_location: string | null
  measurement_method: string | null
  source_name: string | null
  observation_count: number
  minimum: number | null
  maximum: number | null
  mean: number | null
  median: number | null
  standard_deviation: number | null
  time_series: Array<{ date: string; value: number }>
  trend: {
    status: string
    slope_per_day: number | null
    recurring_deterioration: string
  }
}

type AnalysisResponse = {
  water_body_name: string
  parameter: string
  observation_count: number
  groups: AnalysisGroup[]
  data_quality: {
    missing_values: number
    missing_location_count: number
    missing_method_count: number
    missing_source_name_count: number
    calendar_gaps_are_descriptive_not_assumed_sampling_gaps: boolean
  }
  trend_interpretation_is_descriptive_only: boolean
}

type ComparisonSummary = {
  observation_count: number
  minimum: number | null
  maximum: number | null
  mean: number | null
  median: number | null
  standard_deviation: number | null
}

type ComparisonResponse = {
  status: string
  parameter: string
  unit: string | null
  period_a: ComparisonSummary
  period_b: ComparisonSummary
  change: { mean_absolute: number; mean_percent: number | null } | null
  interpretation: string
  recurring_deterioration: string
}

type ComparisonFilters = {
  parameter: string
  source_type: ObservationSource
  sampling_location: string
  measurement_method: string
  source_name: string
  ph_min: string
  ph_max: string
  a_start: string
  a_end: string
  b_start: string
  b_end: string
}

const emptyComparisonFilters = (): ComparisonFilters => ({
  parameter: 'pH',
  source_type: 'laboratory',
  sampling_location: '',
  measurement_method: '',
  source_name: '',
  ph_min: '',
  ph_max: '',
  a_start: '',
  a_end: '',
  b_start: '',
  b_end: '',
})

function WorkspaceGate() {
  return (
    <section className="workspace-page">
      <div className="workspace-shell">
        <p className="workspace-eyebrow">RESEARCH WORKSPACE</p>
        <h1>Sign in to access lake data</h1>
        <p className="workspace-intro">
          Observation and analysis endpoints require an authenticated account.
          No sample data is displayed here.
        </p>
        <Link className="workspace-action-link" to="/sign-in">
          Sign in
        </Link>
      </div>
    </section>
  )
}

function ResearchWorkspacePage() {
  const { user, loading: authLoading } = useAuth()
  const [waterBodies, setWaterBodies] = useState<WaterBody[]>([])
  const [waterBodyId, setWaterBodyId] = useState<number | null>(null)
  const [activities, setActivities] = useState<RestorationActivity[]>([])
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedTab = searchParams.get('tab')
  const tab: WorkspaceTab = requestedTab === 'comparison' || requestedTab === 'analysis' || requestedTab === 'observations'
    ? requestedTab : location.pathname === '/intelligence' ? 'analysis' : 'observations'
  const setTab = (value: WorkspaceTab) => setSearchParams({ tab: value })
  const [loading, setLoading] = useState(() => Boolean(user))
  const [error, setError] = useState<string | null>(null)
  const canWriteObservations =
    user?.role === 'admin' || user?.role === 'environmental_researcher'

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
          setError(apiErrorMessage(loadError, 'Could not load research data.'))
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [user])

  if (authLoading) {
    return (
      <section className="workspace-page">
        <div className="workspace-shell">
          <p role="status">Restoring authenticated session…</p>
        </div>
      </section>
    )
  }
  if (!user) return <WorkspaceGate />

  return (
    <section className="workspace-page">
      <div className="workspace-shell">
        <p className="workspace-eyebrow">AQUARESTORE · INTELLIGENCE</p>
        <h1>Research workspace</h1>
        <p className="workspace-intro">
          Explore recorded measurements and descriptive statistics. Trends and
          comparisons are not proof of restoration causality.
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
          <p role="status">Loading lake records…</p>
        ) : waterBodies.length === 0 ? (
          <p className="workspace-empty">
            No water bodies were returned by the API.
          </p>
        ) : (
          <>
            <nav aria-label="Research sections" className="workspace-tabs">
              {(
                [
                  ['observations', 'Observations'],
                  ['analysis', 'Statistics & time series'],
                  ['comparison', 'Historical comparison'],
                ] as const
              ).map(([value, label]) => (
                <button
                  aria-current={tab === value ? 'page' : undefined}
                  key={value}
                  onClick={() => setTab(value)}
                  type="button"
                >
                  {label}
                </button>
              ))}
            </nav>
            {waterBodyId !== null && tab === 'observations' && (
              <ObservationsWorkspace
                canWrite={Boolean(canWriteObservations)}
                key={waterBodyId}
                waterBodyId={waterBodyId}
              />
            )}
            {waterBodyId !== null && tab === 'analysis' && (
              <AnalysisWorkspace key={waterBodyId} waterBodyId={waterBodyId} />
            )}
            {waterBodyId !== null && tab === 'comparison' && (
              <ComparisonWorkspace
                activities={activities.filter(
                  (activity) => activity.water_body_id === waterBodyId,
                )}
                key={waterBodyId}
                waterBodyId={waterBodyId}
              />
            )}
          </>
        )}
      </div>
    </section>
  )
}

function newObservation(waterBodyId: number): ObservationPayload {
  return {
    water_body_id: waterBodyId,
    parameter: 'pH',
    value: 0,
    unit: 'pH',
    observation_date: '',
    source_type: 'laboratory',
    source_name: null,
    sampling_location: null,
    measurement_method: null,
    notes: null,
  }
}

function fetchObservations(
  waterBodyId: number,
  filters: {
    parameter: string
    source_type: string
    start_date: string
    end_date: string
  },
) {
  const params: Record<string, string | number> = { water_body_id: waterBodyId }
  Object.entries(filters).forEach(([key, value]) => {
    if (value) params[key] = value
  })
  return api.get<Observation[]>('/environmental-observations/', { params })
}

function ObservationsWorkspace({
  canWrite,
  waterBodyId,
}: {
  canWrite: boolean
  waterBodyId: number
}) {
  const [observations, setObservations] = useState<Observation[]>([])
  const [filters, setFilters] = useState({
    parameter: '',
    source_type: '',
    start_date: '',
    end_date: '',
  })
  const [form, setForm] = useState<ObservationPayload>(() =>
    newObservation(waterBodyId),
  )
  const [editing, setEditing] = useState<Observation | null>(null)
  const [csvFile, setCsvFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const refresh = async (
    requestedFilters = filters,
    showPending = true,
  ) => {
    if (showPending) {
      setLoading(true)
      setError(null)
    }
    try {
      const { data } = await fetchObservations(waterBodyId, requestedFilters)
      setObservations(data)
    } catch (loadError) {
      setError(apiErrorMessage(loadError, 'Could not load observations.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    fetchObservations(waterBodyId, filters)
      .then(({ data }) => {
        if (active) setObservations(data)
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(apiErrorMessage(loadError, 'Could not load observations.'))
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
    // The water-body change should reload the current filters for that lake.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waterBodyId])

  const saveObservation = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    setError(null)
    setMessage(null)
    try {
      const payload = { ...form, water_body_id: waterBodyId }
      if (editing) {
        await api.put(`/environmental-observations/${editing.id}`, payload)
        setMessage('Observation updated.')
      } else {
        await api.post('/environmental-observations/', payload)
        setMessage('Observation recorded.')
      }
      setEditing(null)
      setForm(newObservation(waterBodyId))
      await refresh()
    } catch (saveError) {
      setError(apiErrorMessage(saveError, 'Could not save the observation.'))
    } finally {
      setSaving(false)
    }
  }

  const uploadCsv = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!csvFile) {
      setError('Choose a CSV file to import.')
      return
    }
    setSaving(true)
    setError(null)
    setMessage(null)
    const upload = new FormData()
    upload.append('water_body_id', String(waterBodyId))
    upload.append('file', csvFile)
    try {
      const { data } = await api.post<{ imported_count: number }>(
        '/environmental-observations/upload-csv',
        upload,
      )
      setMessage(`${data.imported_count} observations imported.`)
      setCsvFile(null)
      await refresh()
    } catch (uploadError) {
      setError(apiErrorMessage(uploadError, 'Could not import the CSV file.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="workspace-section">
      <div className="workspace-section-heading">
        <div>
          <h2>Environmental observations</h2>
          <p>
            Laboratory, field and satellite-derived records retain distinct
            source types and provenance.
          </p>
        </div>
      </div>
      <form
        className="workspace-filter-row"
        onSubmit={(event) => {
          event.preventDefault()
          void refresh(filters)
        }}
      >
        <label>
          Parameter
          <select
            onChange={(event) =>
              setFilters({ ...filters, parameter: event.target.value })
            }
            value={filters.parameter}
          >
            <option value="">All parameters</option>
            {parameters.map((parameter) => (
              <option key={parameter}>{parameter}</option>
            ))}
          </select>
        </label>
        <label>
          Source type
          <select
            onChange={(event) =>
              setFilters({ ...filters, source_type: event.target.value })
            }
            value={filters.source_type}
          >
            <option value="">All source types</option>
            {sourceTypes.map((source) => (
              <option key={source}>{source}</option>
            ))}
          </select>
        </label>
        <label>
          From
          <input
            onChange={(event) =>
              setFilters({ ...filters, start_date: event.target.value })
            }
            type="date"
            value={filters.start_date}
          />
        </label>
        <label>
          To
          <input
            onChange={(event) =>
              setFilters({ ...filters, end_date: event.target.value })
            }
            type="date"
            value={filters.end_date}
          />
        </label>
        <button className="workspace-secondary-action" type="submit">
          Apply filters
        </button>
      </form>
      {error && (
        <p className="workspace-message is-error" role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className="workspace-message" role="status">
          {message}
        </p>
      )}
      {loading ? (
        <p role="status">Loading observations…</p>
      ) : observations.length === 0 ? (
        <p className="workspace-empty">
          No observations match these filters. No synthetic values are supplied.
        </p>
      ) : (
        <div className="workspace-table-wrap">
          <table className="workspace-table">
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Parameter</th>
                <th scope="col">Value</th>
                <th scope="col">Source / location / method</th>
                {canWrite && <th scope="col">Edit</th>}
              </tr>
            </thead>
            <tbody>
              {observations.map((observation) => (
                <tr key={observation.id}>
                  <td>{observation.observation_date}</td>
                  <td>{observation.parameter}</td>
                  <td>
                    {observation.value} {observation.unit}
                  </td>
                  <td>
                    {observation.source_type}
                    {observation.source_name
                      ? ` · ${observation.source_name}`
                      : ''}
                    {observation.sampling_location
                      ? ` · ${observation.sampling_location}`
                      : ''}
                    {observation.measurement_method
                      ? ` · ${observation.measurement_method}`
                      : ''}
                  </td>
                  {canWrite && (
                    <td>
                      <button
                        className="workspace-inline-button"
                        onClick={() => {
                          setEditing(observation)
                          setForm({
                            water_body_id: observation.water_body_id,
                            parameter: observation.parameter,
                            value: observation.value,
                            unit: observation.unit,
                            observation_date: observation.observation_date,
                            source_type: observation.source_type,
                            source_name: observation.source_name,
                            sampling_location: observation.sampling_location,
                            measurement_method: observation.measurement_method,
                            notes: observation.notes,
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

      {canWrite ? (
        <>
          <section className="workspace-subsection">
            <h3>{editing ? 'Update observation' : 'Enter observation'}</h3>
            <form className="workspace-form" onSubmit={saveObservation}>
              <label>
                Parameter
                <select
                  onChange={(event) => {
                    const parameter = event.target.value
                    setForm({
                      ...form,
                      parameter,
                      unit: units[parameter][0],
                    })
                  }}
                  value={form.parameter}
                >
                  {parameters.map((parameter) => (
                    <option key={parameter}>{parameter}</option>
                  ))}
                </select>
              </label>
              <label>
                Value
                <input
                  onChange={(event) =>
                    setForm({
                      ...form,
                      value:
                        event.target.value === ''
                          ? Number.NaN
                          : Number(event.target.value),
                    })
                  }
                  required
                  step="any"
                  type="number"
                  value={Number.isNaN(form.value) ? '' : form.value}
                />
              </label>
              <label>
                Unit
                <select
                  onChange={(event) =>
                    setForm({ ...form, unit: event.target.value })
                  }
                  value={form.unit}
                >
                  {units[form.parameter].map((unit) => (
                    <option key={unit}>{unit}</option>
                  ))}
                </select>
              </label>
              <label>
                Observation date
                <input
                  onChange={(event) =>
                    setForm({ ...form, observation_date: event.target.value })
                  }
                  required
                  type="date"
                  value={form.observation_date}
                />
              </label>
              <label>
                Source type
                <select
                  onChange={(event) =>
                    setForm({
                      ...form,
                      source_type: event.target.value as ObservationSource,
                    })
                  }
                  value={form.source_type}
                >
                  {sourceTypes.map((source) => (
                    <option key={source}>{source}</option>
                  ))}
                </select>
              </label>
              <label>
                Source name
                <input
                  maxLength={250}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      source_name: event.target.value || null,
                    })
                  }
                  value={form.source_name ?? ''}
                />
              </label>
              <label>
                Sampling location
                <input
                  maxLength={250}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      sampling_location: event.target.value || null,
                    })
                  }
                  value={form.sampling_location ?? ''}
                />
              </label>
              <label>
                Measurement method
                <input
                  maxLength={250}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      measurement_method: event.target.value || null,
                    })
                  }
                  value={form.measurement_method ?? ''}
                />
              </label>
              <label className="workspace-wide-field">
                Notes
                <textarea
                  onChange={(event) =>
                    setForm({ ...form, notes: event.target.value || null })
                  }
                  rows={2}
                  value={form.notes ?? ''}
                />
              </label>
              <div className="workspace-form-actions">
                <button className="workspace-action" disabled={saving} type="submit">
                  {saving
                    ? 'Saving…'
                    : editing
                      ? 'Save observation'
                      : 'Record observation'}
                </button>
                {editing && (
                  <button
                    className="workspace-secondary-action"
                    onClick={() => {
                      setEditing(null)
                      setForm(newObservation(waterBodyId))
                    }}
                    type="button"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </section>
          <section className="workspace-subsection">
            <h3>Import CSV</h3>
            <p className="workspace-note">
              Required columns: parameter, value, unit, observation_date,
              source_type. Optional provenance columns: source_name,
              sampling_location, measurement_method, notes.
            </p>
            <form className="workspace-upload-form" onSubmit={uploadCsv}>
              <input
                accept=".csv,text/csv"
                onChange={(event) => setCsvFile(event.target.files?.[0] ?? null)}
                type="file"
              />
              <button className="workspace-secondary-action" disabled={saving} type="submit">
                Import selected CSV
              </button>
            </form>
          </section>
        </>
      ) : (
        <p className="workspace-note">
          Your role is read-only. Observation entry and CSV import require an
          administrator or environmental researcher account.
        </p>
      )}
    </section>
  )
}

function AnalysisWorkspace({ waterBodyId }: { waterBodyId: number }) {
  const [parameter, setParameter] = useState('pH')
  const [sourceType, setSourceType] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null)
  const [selectedGroup, setSelectedGroup] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const requestAnalysis = (
    bodyId: number,
    selectedParameter: string,
    selectedSource: string,
    from: string,
    to: string,
  ) => {
    const params: Record<string, string> = {}
    if (from) params.start_date = from
    if (to) params.end_date = to
    if (selectedSource) params.source_type = selectedSource
    return api.get<AnalysisResponse>(
      `/analysis/water-bodies/${bodyId}/parameters/${encodeURIComponent(selectedParameter)}`,
      { params },
    )
  }

  const loadAnalysis = async () => {
    try {
      const { data } = await requestAnalysis(
        waterBodyId,
        parameter,
        sourceType,
        startDate,
        endDate,
      )
      setAnalysis(data)
      setError(null)
      setSelectedGroup(0)
    } catch (analysisError) {
      setError(apiErrorMessage(analysisError, 'Analysis request failed.'))
      setAnalysis(null)
    }
  }

  const runAnalysis = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setLoading(true)
    setError(null)
    try {
      await loadAnalysis()
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    requestAnalysis(waterBodyId, parameter, sourceType, startDate, endDate)
      .then(({ data }) => {
        if (active) {
          setAnalysis(data)
          setError(null)
          setSelectedGroup(0)
        }
      })
      .catch((analysisError: unknown) => {
        if (active) {
          setError(apiErrorMessage(analysisError, 'Analysis request failed.'))
          setAnalysis(null)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
    // Re-run when the water body changes; explicit filters are controlled by submit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waterBodyId])

  const group = analysis?.groups[selectedGroup]

  return (
    <section className="workspace-section">
      <div className="workspace-section-heading">
        <div>
          <h2>Parameter statistics</h2>
          <p>
            Summaries are calculated from records matching the selected
            parameter and filters. They are descriptive, not a lake health score.
          </p>
        </div>
      </div>
      <form className="workspace-filter-row" onSubmit={runAnalysis}>
        <label>
          Parameter
          <select
            onChange={(event) => setParameter(event.target.value)}
            value={parameter}
          >
            {parameters.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label>
          Source type
          <select
            onChange={(event) => setSourceType(event.target.value)}
            value={sourceType}
          >
            <option value="">All source types</option>
            {sourceTypes.map((source) => (
              <option key={source}>{source}</option>
            ))}
          </select>
        </label>
        <label>
          From
          <input
            onChange={(event) => setStartDate(event.target.value)}
            type="date"
            value={startDate}
          />
        </label>
        <label>
          To
          <input
            onChange={(event) => setEndDate(event.target.value)}
            type="date"
            value={endDate}
          />
        </label>
        <button className="workspace-secondary-action" type="submit">
          Analyze
        </button>
      </form>
      {error && (
        <p className="workspace-message is-error" role="alert">
          {error}
        </p>
      )}
      {loading ? (
        <p role="status">Calculating statistics…</p>
      ) : !analysis ? (
        <p className="workspace-empty">
          Analysis has not been returned by the API.
        </p>
      ) : analysis.observation_count === 0 ? (
        <p className="workspace-empty">
          No observations are available for {analysis.parameter} under these
          filters. Statistics and trend conclusions are withheld.
        </p>
      ) : (
        <>
          {analysis.groups.length > 1 && (
            <label className="workspace-group-select">
              Source / unit / location / method group
              <select
                onChange={(event) => setSelectedGroup(Number(event.target.value))}
                value={selectedGroup}
              >
                {analysis.groups.map((item, index) => (
                  <option key={`${item.source_type}-${item.unit}-${index}`} value={index}>
                    {item.source_type} · {item.unit} ·{' '}
                    {item.sampling_location ?? 'location missing'} ·{' '}
                    {item.measurement_method ?? 'method missing'}
                  </option>
                ))}
              </select>
            </label>
          )}
          {group && (
            <>
              <div className="workspace-stat-grid">
                {[
                  ['Count', group.observation_count],
                  ['Minimum', group.minimum],
                  ['Maximum', group.maximum],
                  ['Mean', group.mean],
                  ['Median', group.median],
                  ['Std. deviation', group.standard_deviation],
                ].map(([label, value]) => (
                  <div className="workspace-stat" key={String(label)}>
                    <span>{label}</span>
                    <strong>
                      {typeof value === 'number' ? value.toFixed(3) : '—'}
                    </strong>
                    {label !== 'Count' && group.unit && (
                      <small>{group.unit}</small>
                    )}
                  </div>
                ))}
              </div>
              {group.time_series.length > 0 && (
                <div
                  aria-label={`${analysis.parameter} observations by date`}
                  className="workspace-chart"
                  role="img"
                >
                  <ResponsiveContainer height="100%" width="100%">
                    <LineChart data={group.time_series}>
                      <CartesianGrid stroke="#d8d7ca" strokeDasharray="3 3" />
                      <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} width={48} />
                      <Tooltip />
                      <Line
                        dataKey="value"
                        dot={{ r: 3, fill: '#315d50' }}
                        isAnimationActive={false}
                        stroke="#315d50"
                        strokeWidth={2}
                        type="monotone"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
              <div className="workspace-quality">
                <p>
                  Trend: {group.trend.status}. Recurring deterioration:{' '}
                  {group.trend.recurring_deterioration}. Calendar gaps are
                  descriptive only.
                </p>
                <p>
                  Missing values: {analysis.data_quality.missing_values}
                  {' · '}missing location:{' '}
                  {analysis.data_quality.missing_location_count}
                  {' · '}missing method:{' '}
                  {analysis.data_quality.missing_method_count}
                  {' · '}missing source name:{' '}
                  {analysis.data_quality.missing_source_name_count}
                </p>
              </div>
            </>
          )}
        </>
      )}
    </section>
  )
}

function ComparisonWorkspace({
  activities,
  waterBodyId,
}: {
  activities: RestorationActivity[]
  waterBodyId: number
}) {
  const [mode, setMode] = useState<'periods' | 'restoration'>('periods')
  const [activityId, setActivityId] = useState<number | ''>('')
  const [filters, setFilters] = useState(emptyComparisonFilters)
  const [result, setResult] = useState<ComparisonResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setLoading(true)
    setError(null)
    setResult(null)
    const payload = {
      parameter: filters.parameter,
      source_type: filters.source_type,
      sampling_location: filters.sampling_location,
      measurement_method: filters.measurement_method,
      source_name: filters.source_name || null,
      ph_min: filters.parameter === 'pH' && filters.ph_min ? Number(filters.ph_min) : null,
      ph_max: filters.parameter === 'pH' && filters.ph_max ? Number(filters.ph_max) : null,
    }
    const periods = {
      before: {
        start_date: filters.a_start,
        end_date: filters.a_end,
      },
      after: {
        start_date: filters.b_start,
        end_date: filters.b_end,
      },
    }
    try {
      const response =
        mode === 'periods'
          ? await api.post<ComparisonResponse>('/analysis/compare', {
              water_body_id: waterBodyId,
              ...payload,
              period_a: periods.before,
              period_b: periods.after,
            })
          : await api.post<ComparisonResponse>(
              `/analysis/restoration-activities/${activityId}/compare`,
              { ...payload, ...periods },
            )
      setResult(response.data)
    } catch (compareError) {
      setError(
        apiErrorMessage(
          compareError,
          'Comparison failed. Check dates, provenance and unit compatibility.',
        ),
      )
    } finally {
      setLoading(false)
    }
  }

  const set = (key: keyof ComparisonFilters, value: string) =>
    setFilters((current) => ({ ...current, [key]: value }))
  const selectedActivity = activities.find(
    (activity) => activity.id === activityId,
  )

  return (
    <section className="workspace-section">
      <div className="workspace-section-heading">
        <div>
          <h2>Historical comparison</h2>
          <p>
            Comparisons require matching source type, sampling location,
            measurement method and compatible units. pH interpretation needs an
            applicable range; the API does not infer one.
          </p>
        </div>
      </div>
      <div className="workspace-mode-switch" role="group" aria-label="Comparison mode">
        <button
          aria-pressed={mode === 'periods'}
          onClick={() => setMode('periods')}
          type="button"
        >
          Date ranges
        </button>
        <button
          aria-pressed={mode === 'restoration'}
          onClick={() => setMode('restoration')}
          type="button"
        >
          Restoration-linked
        </button>
      </div>
      {mode === 'restoration' && (
        <label className="workspace-group-select">
          Documented restoration activity
          <select
            onChange={(event) =>
              setActivityId(event.target.value ? Number(event.target.value) : '')
            }
            value={activityId}
          >
            <option value="">Select an activity</option>
            {activities.map((activity) => (
              <option key={activity.id} value={activity.id}>
                {activity.activity_type} · {activity.start_date}
                {activity.end_date ? ` — ${activity.end_date}` : ' · no end date'}
              </option>
            ))}
          </select>
        </label>
      )}
      <form className="workspace-form" onSubmit={submit}>
        <label>
          Parameter
          <select
            onChange={(event) => set('parameter', event.target.value)}
            value={filters.parameter}
          >
            {parameters.map((parameter) => (
              <option key={parameter}>{parameter}</option>
            ))}
          </select>
        </label>
        <label>
          Source type
          <select
            onChange={(event) =>
              set('source_type', event.target.value as ObservationSource)
            }
            value={filters.source_type}
          >
            {sourceTypes.map((source) => (
              <option key={source}>{source}</option>
            ))}
          </select>
        </label>
        <label>
          Sampling location (exact)
          <input
            onChange={(event) => set('sampling_location', event.target.value)}
            required
            value={filters.sampling_location}
          />
        </label>
        <label>
          Measurement method (exact)
          <input
            onChange={(event) => set('measurement_method', event.target.value)}
            required
            value={filters.measurement_method}
          />
        </label>
        <label>
          Source name (optional)
          <input
            onChange={(event) => set('source_name', event.target.value)}
            value={filters.source_name}
          />
        </label>
        <label>
          {mode === 'restoration' ? 'Before start' : 'Period A start'}
          <input
            onChange={(event) => set('a_start', event.target.value)}
            required
            type="date"
            value={filters.a_start}
          />
        </label>
        <label>
          {mode === 'restoration' ? 'Before end' : 'Period A end'}
          <input
            onChange={(event) => set('a_end', event.target.value)}
            required
            type="date"
            value={filters.a_end}
          />
        </label>
        <label>
          {mode === 'restoration' ? 'After start' : 'Period B start'}
          <input
            onChange={(event) => set('b_start', event.target.value)}
            required
            type="date"
            value={filters.b_start}
          />
        </label>
        <label>
          {mode === 'restoration' ? 'After end' : 'Period B end'}
          <input
            onChange={(event) => set('b_end', event.target.value)}
            required
            type="date"
            value={filters.b_end}
          />
        </label>
        {filters.parameter === 'pH' && (
          <>
            <label>
              Applicable pH range minimum (optional)
              <input
                max="14"
                min="0"
                onChange={(event) => set('ph_min', event.target.value)}
                step="any"
                type="number"
                value={filters.ph_min}
              />
            </label>
            <label>
              Applicable pH range maximum (optional)
              <input
                max="14"
                min="0"
                onChange={(event) => set('ph_max', event.target.value)}
                step="any"
                type="number"
                value={filters.ph_max}
              />
            </label>
          </>
        )}
        <div className="workspace-form-actions workspace-wide-field">
          <button
            className="workspace-action"
            disabled={
              loading ||
              (mode === 'restoration' &&
                (!selectedActivity || !selectedActivity.end_date))
            }
            type="submit"
          >
            {loading ? 'Comparing…' : 'Compare records'}
          </button>
        </div>
      </form>
      {mode === 'restoration' && selectedActivity && !selectedActivity.end_date && (
        <p className="workspace-message">
          This activity has no documented end date; a before-and-after
          comparison is unavailable.
        </p>
      )}
      {error && (
        <p className="workspace-message is-error" role="alert">
          {error}
        </p>
      )}
      {result && <ComparisonResult result={result} />}
    </section>
  )
}

function ComparisonResult({ result }: { result: ComparisonResponse }) {
  return (
    <div className="workspace-comparison-result" role="status">
      <div>
        <span className="workspace-eyebrow">RESULT · {result.status}</span>
        <h3>
          {result.parameter}
          {result.unit ? ` · ${result.unit}` : ''}
        </h3>
      </div>
      <div className="workspace-comparison-columns">
        <div>
          <strong>Period A / before</strong>
          <span>{result.period_a.observation_count} observations</span>
          <span>Mean: {result.period_a.mean?.toFixed(3) ?? '—'}</span>
          <span>Min / max: {result.period_a.minimum?.toFixed(3) ?? '—'} / {result.period_a.maximum?.toFixed(3) ?? '—'}</span>
          <span>Median / SD: {result.period_a.median?.toFixed(3) ?? '—'} / {result.period_a.standard_deviation?.toFixed(3) ?? '—'}</span>
        </div>
        <div>
          <strong>Period B / after</strong>
          <span>{result.period_b.observation_count} observations</span>
          <span>Mean: {result.period_b.mean?.toFixed(3) ?? '—'}</span>
          <span>Min / max: {result.period_b.minimum?.toFixed(3) ?? '—'} / {result.period_b.maximum?.toFixed(3) ?? '—'}</span>
          <span>Median / SD: {result.period_b.median?.toFixed(3) ?? '—'} / {result.period_b.standard_deviation?.toFixed(3) ?? '—'}</span>
        </div>
        {result.change && (
          <div>
            <strong>Mean change</strong>
            <span>{result.change.mean_absolute.toFixed(3)}</span>
            <span>
              {result.change.mean_percent === null
                ? 'Percent change not meaningful'
                : `${result.change.mean_percent.toFixed(2)}%`}
            </span>
          </div>
        )}
      </div>
      <p>
        Interpretation: <strong>{result.interpretation}</strong>. Recurring
        deterioration: {result.recurring_deterioration}.
      </p>
      <p className="workspace-note">
        Interpretation is evidence-limited and descriptive; it does not
        establish that a restoration activity caused any change.
      </p>
    </div>
  )
}

export default ResearchWorkspacePage
