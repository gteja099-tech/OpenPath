"""Generate all 6 50-page handwritten-style OpenPath course PDFs and check for overflow."""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from notebook_engine import build_course_pdf
import python_course
import java_course
import dsa_course
import webdev_course
import dbms_course
import springboot_course

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT_DIR = os.path.join(ROOT, "frontend", "public", "courses")

COURSES = [
    ("Python Programming", "python-programming-notes.pdf", python_course),
    ("Java Programming", "java-programming-notes.pdf", java_course),
    ("Data Structures and Algorithms", "dsa-notes.pdf", dsa_course),
    ("HTML, CSS and JavaScript", "web-development-notes.pdf", webdev_course),
    ("SQL and Database Management Systems", "sql-dbms-notes.pdf", dbms_course),
    ("Spring Boot", "spring-boot-notes.pdf", springboot_course),
]


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    summary = []
    for title, filename, mod in COURSES:
        out_path = os.path.join(OUT_DIR, filename)
        pages = mod.get_pages()
        count, size_bytes = build_course_pdf(title, out_path, pages)
        kb = round(size_bytes / 1024)
        print(f"GENERATED {filename}: {count} pages, {kb} KB")
        summary.append((title, filename, count, kb))
    print(f"ALL {len(summary)} COURSE PDFS COMPLETE.")


if __name__ == "__main__":
    main()
