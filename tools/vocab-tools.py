#!/usr/bin/env python3
"""
vocab-tools.py — AI English Vocabulary Database Manager
No external dependencies (Python 3 stdlib only).
"""

import argparse
import csv
import json
import os
import sys
from collections import OrderedDict

# ─── Category display names ───────────────────────────────────────────
CATEGORY_LABELS = {
    "ai-ecosystem": "AI生态",
    "chat-tools": "对话工具",
    "dev-tools": "开发工具",
    "core-ml-terms": "核心术语",
    "media-tools": "媒体工具",
}

# ─── Default paths ────────────────────────────────────────────────────
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.dirname(SCRIPT_DIR)
DEFAULT_VOCAB = os.path.join(PROJECT_DIR, "vocab.json")


# ═══════════════════════════════════════════════════════════════════════
#  Helpers
# ═══════════════════════════════════════════════════════════════════════

def load_vocab(path):
    """Load vocab JSON file.  Returns list of dicts."""
    if not os.path.exists(path):
        print(f"[ERROR] 文件不存在: {path}", file=sys.stderr)
        sys.exit(1)
    try:
        with open(path, "r", encoding="utf-8") as fh:
            data = json.load(fh)
    except json.JSONDecodeError as e:
        line = e.lineno
        print(f"[ERROR] JSON 解析失败: {path} (第 {line} 行): {e.msg}", file=sys.stderr)
        sys.exit(1)
    if not isinstance(data, list):
        print(f"[ERROR] 根元素必须是 JSON 数组, 实际为: {type(data).__name__}", file=sys.stderr)
        sys.exit(1)
    return data


def save_vocab(path, data):
    """Save vocab list as indented JSON."""
    with open(path, "w", encoding="utf-8") as fh:
        json.dump(data, fh, ensure_ascii=False, indent=2)
        fh.write("\n")


def build_index(data):
    """Return dict mapping lowercased 'en' → (original_entry, list_index)."""
    idx = OrderedDict()
    for i, entry in enumerate(data):
        key = entry.get("en", "").strip().lower()
        if key:
            idx[key] = (entry, i)
    return idx


def read_csv_vocab(path):
    """Read a CSV file and return list of vocab dicts.  Reports line number on error."""
    if not os.path.exists(path):
        print(f"[ERROR] 文件不存在: {path}", file=sys.stderr)
        sys.exit(1)

    rows = []
    with open(path, "r", encoding="utf-8-sig") as fh:   # utf-8-sig handles BOM
        reader = csv.reader(fh)
        for i, raw_row in enumerate(reader, start=1):
            # skip empty rows
            if not raw_row or all(cell.strip() == "" for cell in raw_row):
                continue
            if len(raw_row) < 4:
                print(f"[WARN] 第 {i} 行: 列数不足 (需要 4 列, 实际 {len(raw_row)}), 跳过",
                      file=sys.stderr)
                continue
            en, cn, example, category = raw_row[0].strip(), raw_row[1].strip(), \
                                        raw_row[2].strip(), raw_row[3].strip()
            if not en:
                print(f"[WARN] 第 {i} 行: en 字段为空, 跳过", file=sys.stderr)
                continue
            rows.append({
                "en": en,
                "cn": cn,
                "example": example,
                "category": category,
            })
    return rows


def export_vocab(data, fmt, output_path):
    """Export vocab list to JSON or CSV."""
    if fmt == "json":
        save_vocab(output_path, data)
        print(f"[OK] 已导出 {len(data)} 个单词 → {output_path}")
    elif fmt == "csv":
        with open(output_path, "w", encoding="utf-8-sig", newline="") as fh:
            writer = csv.writer(fh)
            writer.writerow(["en", "cn", "example", "category"])
            for entry in data:
                writer.writerow([
                    entry.get("en", ""),
                    entry.get("cn", ""),
                    entry.get("example", ""),
                    entry.get("category", ""),
                ])
        print(f"[OK] 已导出 {len(data)} 个单词 → {output_path}")
    else:
        print(f"[ERROR] 不支持的格式: {fmt}", file=sys.stderr)
        sys.exit(1)


def import_vocab(existing, incoming, by="en"):
    """
    Merge incoming list into existing list.
    Dedup by the lowercase 'en' field.
    Returns (added, skipped, merged_list).
    """
    idx = build_index(existing)
    added = 0
    skipped = 0
    for entry in incoming:
        key = entry.get("en", "").strip().lower()
        if not key:
            skipped += 1
            continue
        if key in idx:
            skipped += 1
        else:
            existing.append(entry)
            idx[key] = (entry, len(existing) - 1)
            added += 1
    return added, skipped, existing


# ═══════════════════════════════════════════════════════════════════════
#  Command handlers
# ═══════════════════════════════════════════════════════════════════════

def cmd_export(args):
    """Export vocab database to JSON or CSV."""
    data = load_vocab(args.vocab or DEFAULT_VOCAB)
    ext = args.format
    if args.output:
        out = args.output
    else:
        out = os.path.join(PROJECT_DIR, f"vocab-export.{ext}")
    export_vocab(data, ext, out)


def cmd_import(args):
    """Import from JSON or CSV, with auto-dedup."""
    existing = load_vocab(args.vocab or DEFAULT_VOCAB)

    if args.file.lower().endswith(".json"):
        incoming = load_vocab(args.file)
    elif args.file.lower().endswith(".csv"):
        incoming = read_csv_vocab(args.file)
    else:
        print(f"[ERROR] 不支持的文件类型: {args.file} (需要 .json 或 .csv)", file=sys.stderr)
        sys.exit(1)

    added, skipped, merged = import_vocab(existing, incoming)
    out_path = args.vocab or DEFAULT_VOCAB
    save_vocab(out_path, merged)
    print(f"[OK] 导入完成: 新增 {added} 个单词, 跳过 {skipped} 个重复")


def cmd_stats(args):
    """Show vocabulary statistics with category tree."""
    data = load_vocab(args.vocab or DEFAULT_VOCAB)

    total = len(data)
    cat_counts = {}
    for entry in data:
        cat = entry.get("category", "未分类")
        cat_counts[cat] = cat_counts.get(cat, 0) + 1

    print(f"\n{'='*50}")
    print(f"  单词总数: {total}")
    print(f"{'='*50}")

    # Category tree
    sorted_cats = sorted(cat_counts.items(), key=lambda x: x[1], reverse=True)
    for i, (cat_key, count) in enumerate(sorted_cats):
        label = CATEGORY_LABELS.get(cat_key, cat_key)
        is_last = (i == len(sorted_cats) - 1)
        prefix = "└── " if is_last else "├── "
        print(f"  {prefix}{label} ({cat_key}): {count} 个")

    print(f"{'='*50}\n")


def cmd_merge(args):
    """Merge another JSON file into vocab.json, dedup and save."""
    existing = load_vocab(args.vocab or DEFAULT_VOCAB)
    incoming = load_vocab(args.file)

    added, skipped, merged = import_vocab(existing, incoming)
    out_path = args.vocab or DEFAULT_VOCAB
    save_vocab(out_path, merged)
    print(f"[OK] 合并完成: 新增 {added} 个单词, 跳过 {skipped} 个重复 (总计 {len(merged)} 个)")


def cmd_add(args):
    """Add a single word entry."""
    existing = load_vocab(args.vocab or DEFAULT_VOCAB)
    idx = build_index(existing)
    key = args.en.strip().lower()

    if key in idx:
        print(f"[SKIP] 单词 \"{args.en}\" 已存在, 跳过", file=sys.stderr)
        sys.exit(0)

    entry = {
        "en": args.en,
        "cn": args.cn or "",
        "example": args.example or "",
        "category": args.category or "",
    }
    existing.append(entry)
    out_path = args.vocab or DEFAULT_VOCAB
    save_vocab(out_path, existing)
    print(f"[OK] 已添加: {args.en}")


# ═══════════════════════════════════════════════════════════════════════
#  Main
# ═══════════════════════════════════════════════════════════════════════

def main():
    parser = argparse.ArgumentParser(
        description="AI English Vocabulary Database Manager",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
示例:
  python vocab-tools.py stats
  python vocab-tools.py export --format json
  python vocab-tools.py export --format csv --output my-vocab.csv
  python vocab-tools.py import --file new-words.json
  python vocab-tools.py import --file new-words.csv
  python vocab-tools.py merge --file extra.json
  python vocab-tools.py add --en "hello" --cn "你好" --example "Hello, world!" --category "chat-tools"
        """.strip(),
    )

    parser.add_argument(
        "--vocab",
        default=DEFAULT_VOCAB,
        help=f"词库文件路径 (默认: {DEFAULT_VOCAB})",
    )

    sub = parser.add_subparsers(dest="command", help="可用命令")

    # --- export ---
    p_export = sub.add_parser("export", help="导出词库")
    p_export.add_argument("--format", choices=["json", "csv"], required=True, help="导出格式")
    p_export.add_argument("--output", default=None, help="输出文件路径")

    # --- import ---
    p_import = sub.add_parser("import", help="从文件导入单词 (自动去重)")
    p_import.add_argument("--file", required=True, help="导入文件 (.json 或 .csv)")

    # --- stats ---
    p_stats = sub.add_parser("stats", help="显示词库统计信息")

    # --- merge ---
    p_merge = sub.add_parser("merge", help="合并另一个 JSON 词库")
    p_merge.add_argument("--file", required=True, help="待合并的 JSON 文件")

    # --- add ---
    p_add = sub.add_parser("add", help="添加单个单词")
    p_add.add_argument("--en", required=True, help="英文单词")
    p_add.add_argument("--cn", default="", help="中文释义")
    p_add.add_argument("--example", default="", help="例句")
    p_add.add_argument("--category", default="", help="分类")

    args = parser.parse_args()

    if args.command is None:
        parser.print_help()
        sys.exit(1)

    # Dispatch
    if args.command == "export":
        cmd_export(args)
    elif args.command == "import":
        cmd_import(args)
    elif args.command == "stats":
        cmd_stats(args)
    elif args.command == "merge":
        cmd_merge(args)
    elif args.command == "add":
        cmd_add(args)
    else:
        parser.print_help()
        sys.exit(1)


if __name__ == "__main__":
    main()
