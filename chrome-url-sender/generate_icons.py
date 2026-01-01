from PIL import Image, ImageDraw

def create_icon(size, filename):
    img = Image.new('RGB', (size, size), color = (76, 175, 80)) # Green color
    d = ImageDraw.Draw(img)
    d.text((size//4, size//4), "URL", fill=(255, 255, 255))
    img.save(filename)

sizes = [16, 48, 128]
for size in sizes:
    create_icon(size, f"images/icon{size}.png")

print("Icons created.")
