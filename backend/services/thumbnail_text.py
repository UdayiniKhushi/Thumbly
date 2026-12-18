
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


FONT_PATH = (
    Path(__file__).resolve().parent.parent
    / "assets"
    / "Anton-Regular.ttf"
)


def wrap_text(draw, text, font, max_width):
    words = text.split()
    lines = []
    current_line = ""

    for word in words:
        test_line = (
            f"{current_line} {word}".strip()
        )

        bbox = draw.textbbox(
            (0, 0),
            test_line,
            font=font
        )

        width = bbox[2] - bbox[0]

        if width <= max_width or not current_line:
            current_line = test_line
        else:
            lines.append(current_line)
            current_line = word

    if current_line:
        lines.append(current_line)

    return lines


def add_thumbnail_text(
    image_bytes: bytes,
    text: str
) -> bytes:

    if not text or not text.strip():
        return image_bytes

    if not FONT_PATH.exists():
        raise FileNotFoundError(
            f"Thumbnail font not found: {FONT_PATH}"
        )

    image = Image.open(
        BytesIO(image_bytes)
    ).convert("RGBA")

    width, height = image.size

    draw = ImageDraw.Draw(image)

    padding = max(16, int(width * 0.025))
    max_text_width = int(width * 0.82)
    max_text_height = int(height * 0.28)

    # Find a font size that fits the thumbnail.
    selected_font = None
    selected_lines = []

    for font_size in range(110, 35, -2):

        font = ImageFont.truetype(
            str(FONT_PATH),
            font_size
        )

        lines = wrap_text(
            draw,
            text.strip(),
            font,
            max_text_width
        )

        line_height = int(font_size * 1.2)
        total_height = len(lines) * line_height

        line_widths = [
            draw.textbbox(
                (0, 0),
                line,
                font=font
            )[2]
            for line in lines
        ]

        total_width = max(line_widths, default=0)

        if (
            total_width <= max_text_width
            and total_height <= max_text_height
        ):
            selected_font = font
            selected_lines = lines
            break

    if selected_font is None:
        selected_font = ImageFont.truetype(
            str(FONT_PATH),
            36
        )

        selected_lines = wrap_text(
            draw,
            text.strip(),
            selected_font,
            max_text_width
        )

    line_height = int(selected_font.size * 1.2)

    text_width = max(
        draw.textbbox(
            (0, 0),
            line,
            font=selected_font
        )[2]
        for line in selected_lines
    )

    text_height = len(selected_lines) * line_height

    # Position the text in the lower-left area.
    x = int(width * 0.05)
    y = height - text_height - (padding * 2) - int(height * 0.04)

    # Draw a subtle dark background panel.
    panel = Image.new(
        "RGBA",
        image.size,
        (0, 0, 0, 0)
    )

    panel_draw = ImageDraw.Draw(panel)

    panel_draw.rounded_rectangle(
        (
            x - padding,
            y - padding,
            x + text_width + padding,
            y + text_height + padding,
        ),
        radius=18,
        fill=(0, 0, 0, 155)
    )

    image = Image.alpha_composite(image, panel)

    draw = ImageDraw.Draw(image)

    # Draw each line with a dark outline.
    for index, line in enumerate(selected_lines):

        draw.text(
            (x, y + index * line_height),
            line,
            font=selected_font,
            fill=(255, 255, 255, 255),
            stroke_width=max(
                2,
                selected_font.size // 18
            ),
            stroke_fill=(0, 0, 0, 255)
        )

    # Return the final PNG bytes.
    output = BytesIO()

    image.save(
        output,
        format="PNG"
    )

    return output.getvalue()
