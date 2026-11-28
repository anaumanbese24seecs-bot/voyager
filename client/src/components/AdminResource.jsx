import { useMemo, useState } from 'react';
import Modal from './Modal';
import { EmptyState, ErrorPanel, FieldError, Loader } from './UI';
import { useApi } from '../hooks/useApi';
import { useToast } from '../context/ToastContext';
import api, { getApiError } from '../api/client';
import { splitList, truncate } from '../utils/format';

const getPath = (object, path) =>
  path.split('.').reduce((current, key) => (current ? current[key] : undefined), object);

const setPath = (object, path, value) => {
  const keys = path.split('.');
  const next = { ...object };
  let cursor = next;
  keys.forEach((key, index) => {
    if (index === keys.length - 1) cursor[key] = value;
    else {
      cursor[key] = { ...(cursor[key] || {}) };
      cursor = cursor[key];
    }
  });
  return next;
};

const initialValue = (field, item) => {
  if (!item) {
    if (field.type === 'checkbox') return field.default ?? false;
    return field.default ?? '';
  }
  const value = getPath(item, field.key);
  if (field.type === 'checkbox') return Boolean(value);
  if (field.type === 'list' || field.type === 'numberList') return (value || []).join(', ');
  if (field.type === 'date') return value ? String(value).slice(0, 10) : '';
  if (value === null || value === undefined) return '';
  return String(value);
};

const buildForm = (fields, item) =>
  fields.reduce((acc, field) => {
    acc[field.key] = initialValue(field, item);
    return acc;
  }, {});

export default function AdminResource({
  title,
  singular,
  description,
  endpoint,
  columns,
  fields,
  lookups = {},
  onChanged,
}) {
  const singularLabel = singular || title.replace(/s$/, '');
  const url = `/admin/${endpoint}?limit=200`;
  const { data: items, loading, error, refetch } = useApi(url, [url]);
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setForm(buildForm(fields, null));
    setFieldErrors({});
    setServerError('');
    setOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm(buildForm(fields, item));
    setFieldErrors({});
    setServerError('');
    setOpen(true);
  };

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field.key]: value }));
    if (fieldErrors[field.key]) {
      setFieldErrors((current) => ({ ...current, [field.key]: '' }));
    }
    if (serverError) setServerError('');
  };

  const payload = useMemo(() => {
    let output = {};
    fields.forEach((field) => {
      const raw = form[field.key];
      let value;
      if (field.type === 'checkbox') value = Boolean(raw);
      else if (field.type === 'number') value = raw === '' ? undefined : Number(raw);
      else if (field.type === 'list') value = splitList(raw);
      else if (field.type === 'numberList') value = splitList(raw).map(Number).filter((n) => Number.isFinite(n));
      else if (field.type === 'select') value = raw === '' ? undefined : raw;
      else if (field.type === 'date') value = raw || undefined;
      else value = raw;
      if (value === undefined) return;
      output = field.key.includes('.') ? setPath(output, field.key, value) : { ...output, [field.key]: value };
    });
    return output;
  }, [fields, form]);

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setFieldErrors({});
    setServerError('');
    try {
      if (editing) await api.put(`/admin/${endpoint}/${editing._id}`, payload);
      else await api.post(`/admin/${endpoint}`, payload);
      await refetch();
      setOpen(false);
      showToast(editing ? `${title} updated.` : `${title} created.`);
      onChanged?.();
    } catch (err) {
      const parsed = getApiError(err);
      setFieldErrors(parsed.fieldErrors);
      setServerError(parsed.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item) => {
    if (!window.confirm(`Delete “${item.name || item.title}”? This cannot be undone.`)) return;
    try {
      await api.delete(`/admin/${endpoint}/${item._id}`);
      await refetch();
      showToast('Record deleted.');
      onChanged?.();
    } catch (err) {
      showToast(getApiError(err).message, 'error');
    }
  };

  const renderField = (field) => {
    const options = typeof field.options === 'function' ? field.options(lookups) : field.options;
    const common = {
      id: `admin-${field.key.replace(/\./g, '-')}`,
      value: form[field.key] ?? '',
      onChange: (event) =>
        update(field, field.type === 'checkbox' ? event.target.checked : event.target.value),
    };
    return (
      <div className={`form-group ${field.full ? 'form-group-full' : ''}`} key={field.key}>
        {field.type !== 'checkbox' && <label htmlFor={common.id}>{field.label}</label>}
        {field.type === 'textarea' ? (
          <textarea {...common} rows={field.rows || 4} placeholder={field.placeholder} />
        ) : field.type === 'select' ? (
          <select {...common}>
            {!field.required && <option value="">{field.emptyLabel || 'Not set'}</option>}
            {(options || []).map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        ) : field.type === 'checkbox' ? (
          <label className="admin-check-line">
            <input
              id={common.id}
              type="checkbox"
              checked={Boolean(form[field.key])}
              onChange={common.onChange}
            />
            <span>{field.checkboxLabel || field.label}</span>
          </label>
        ) : (
          <input
            {...common}
            type={field.type === 'number' || field.type === 'numberList' ? 'number' : field.type === 'date' ? 'date' : 'text'}
            step={field.step || 'any'}
            placeholder={field.placeholder}
          />
        )}
        {field.help && <span className="muted small">{field.help}</span>}
        <FieldError>{fieldErrors[field.key]}</FieldError>
      </div>
    );
  };

  return (
    <div className="admin-resource">
      <div className="admin-section-head">
        <div>
          <span className="kicker">Manage</span>
          <h2>{title}</h2>
          {description && <p className="muted">{description}</p>}
        </div>
        <button className="btn btn-primary btn-small" type="button" onClick={openCreate}>
          + New {singularLabel}
        </button>
      </div>

      {error ? (
        <ErrorPanel message={error.message} onRetry={refetch} />
      ) : loading ? (
        <Loader label="Loading records…" />
      ) : items?.length ? (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column.key}>{column.label}</th>
                ))}
                <th className="admin-actions-col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item._id}>
                  {columns.map((column) => (
                    <td key={column.key}>
                      {column.render
                        ? column.render(item)
                        : Array.isArray(getPath(item, column.key))
                          ? getPath(item, column.key).join(', ')
                          : typeof getPath(item, column.key) === 'boolean'
                            ? getPath(item, column.key)
                              ? 'Yes'
                              : 'No'
                            : truncate(String(getPath(item, column.key) ?? '—'), column.length || 48)}
                    </td>
                  ))}
                  <td className="admin-actions-col">
                    <button className="btn btn-text" type="button" onClick={() => openEdit(item)}>
                      Edit
                    </button>
                    <button className="btn btn-text danger-text" type="button" onClick={() => remove(item)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title={`No ${title.toLowerCase()} yet`} actionLabel={`Create ${singularLabel}`} onAction={openCreate}>
          <p>Add the first record to make it available across Voyager.</p>
        </EmptyState>
      )}

      <Modal
        open={open}
        title={editing ? `Edit ${singularLabel}` : `New ${singularLabel}`}
        onClose={() => setOpen(false)}
        size="lg"
      >
        <form className="admin-form" onSubmit={save}>
          <div className="admin-form-grid">{fields.map(renderField)}</div>
          {serverError && <div className="v-error-inline">{serverError}</div>}
          <div className="modal-actions">
            <button className="btn btn-text" type="button" onClick={() => setOpen(false)}>
              Cancel<span>→</span>
            </button>
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Save Changes' : 'Create'}
              {!saving && <span>→</span>}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
