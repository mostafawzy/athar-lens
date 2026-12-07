"""Build reference crops and staged perturbations from the demo illustration."""
import json
from pathlib import Path
from PIL import Image, ImageEnhance

image = Image.open('dist/vitrine.jpg').convert('RGB')
boxes = {'hippo': (.11,.28,.46,.77), 'shabti': (.54,.17,.89,.77)}
def crop(box):
    return image.crop(tuple(round(value * dimension) for value, dimension in zip(box, image.size * 2)))
def pixels(crop):
    return list(crop.resize((24,24),Image.Resampling.BILINEAR).tobytes())
references = {}
probes = {}
for key, box in boxes.items():
    reference = crop(box)
    references[key] = pixels(reference)
    shifted = crop(tuple(value + .018 for value in box))
    probes[key] = [pixels(ImageEnhance.Brightness(shifted).enhance(.87)), pixels(ImageEnhance.Contrast(reference).enhance(1.15))]
Path('dist/reference-pixels.json').write_text(json.dumps(references,separators=(',',':')))
Path('experiments/probe-pixels.json').write_text(json.dumps(probes,separators=(',',':')))
