import { useState } from 'react';

function FormField({
  id, label, error, type = 'text', ...inputProps
}) {
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';

  return (
    <div className="form-field">
      <label htmlFor={id}>{label}</label>
      <div className="input-wrap">
        <input
          id={id}
          name={id}
          type={isPassword && visible ? 'text' : type}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={error ? 'input-invalid' : ''}
          {...inputProps}
        />
        {isPassword && (
          <button
            type="button"
            className="show-btn"
            onClick={() => setVisible(!visible)}
            aria-label={visible ? 'Hide password' : 'Show password'}
          >
            [{visible ? 'hide' : 'show'}]
          </button>
        )}
      </div>
      {error && <p id={`${id}-error`} className="form-error">! {error}</p>}
    </div>
  );
}

export default FormField;
