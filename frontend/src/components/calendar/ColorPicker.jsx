import { CALENDAR_COLORS } from '../../constants/calendarColors';
import { colorTheme } from '../../constants/calendarColors';

export default function ColorPicker({ value, onChange }) {
  return (
    <div className="color-picker-grid">
      {CALENDAR_COLORS.map((c) => {
        const isSelected = value?.toUpperCase() === c.hex.toUpperCase();
        return (
          <button
            key={c.hex}
            type="button"
            className={`color-swatch-item ${isSelected ? 'color-swatch-selected' : ''}`}
            onClick={() => onChange(c.hex)}
            title={`${c.name} (${c.hex})`}
          >
            <span
              className="color-circle"
              style={{ backgroundColor: colorTheme(c.hex) }}
            />
            <span className="color-info">
              <span className="color-name">{c.name}</span>
              <span className="color-hex">{c.hex}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}