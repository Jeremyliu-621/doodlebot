// The model's numbers, written by model/export_weights.py after training.
import raw from './model-card.json';

export type ModelCard = {
  val_accuracy: number | null;
  classes: number;
  train_per_class: number;
  weights: number | null;
  megabytes: number | null;
  guess_ms: number | null;
  per_class: Record<string, number>;
  top_confusions: Record<string, number>;
};

export const card = raw as ModelCard;
