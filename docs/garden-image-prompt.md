# Garden photo for "Hope Clinic in your pocket"

The section currently shows an **illustration** (made by `scripts/garden-illustration.cjs`).
To use a photograph, generate or supply one and save it over these two files. No code change is needed.

| File | Size | Weight | Framing |
| --- | --- | --- | --- |
| `public/images/site/app-garden-care.webp` | 2400 × 1350 (16:9) | ≤ 250 KB | People on the right half and near the bottom; the left third sits under the text |
| `public/images/site/app-garden-care-mobile.webp` | 1200 × 900 (4:3) | ≤ 150 KB | Crop of the same picture, close on the people |

Then commit and push: the site picks up the new picture (and its blur preview) at the next deployment.
Do not run the illustration script afterwards, as it writes to the same two files.

## Prompt

> Photorealistic, bright sunny morning in a beautiful lush recreational garden at a modern African healthcare retreat in Cameroon: manicured green lawns, blooming bougainvillea, hibiscus, frangipani and flame trees, a curved stone walking path, shaded pergola, benches, soft golden sunlight, clear blue sky with a few white clouds, vibrant joyful atmosphere. Several elderly (geriatric) Black African patients, women in colourful African wax-print headwraps and dresses and men in light kaftans, some seated in wheelchairs, some walking with canes, sitting on garden benches, smiling and laughing. Attentive, compassionate Black African caregivers and nurses in clean white and sky-blue uniforms tenderly assisting them: holding hands, pushing wheelchairs, sharing tea, listening, gently laughing. Everyone is clearly Black African; warm, dignified, respectful, joyful expressions; mercy and compassion. Wide 16:9 composition, shallow depth of field, rich saturated but natural colours, professional editorial photography, no text, no logos, no watermark, no distorted hands or faces.

## Converting a picture to the right size

```bash
node -e "
const s=require('sharp'), src='garden.jpg', out='public/images/site/';
s(src).resize(2400,1350,{fit:'cover',position:'right bottom'}).webp({quality:78}).toFile(out+'app-garden-care.webp');
s(src).resize(1600,900,{fit:'cover',position:'right bottom'}).extract({left:400,top:0,width:1200,height:900}).webp({quality:76}).toFile(out+'app-garden-care-mobile.webp');
"
```
