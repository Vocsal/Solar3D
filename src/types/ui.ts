export interface PanelListValue {
  label: string;
  value: string;
}

export interface PanelOptions {
  name?: string;
  className?: string;
  top?: string;
  left?: string;
  maxWidth?: string;
  background?: string;
  color?: string;
  title?: string;
  list?: Array<PanelListValue>;
}
