def bounded(value, maximum):
    if not 1 <= value <= maximum:
        raise ValueError(f"Expected 1 to {maximum}")
    return value
