"""Chặn công cụ ghép cũ ghi đè trang đang chạy.

Từ 15/12/2026 site/index.html là nguồn duy nhất, sửa trực tiếp. Các script ghép cũ (ghep, thay_dot2, chen_*, add6, vrm)
thay nguyên khối bằng mã tháng 12 nên sẽ xóa các sửa sau đó. Chúng chỉ còn chạy được trên một bản sao để tham khảo.
"""
import os
import sys

GOC = os.path.realpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'site'))


def chan(dich):
    """Thoát mã 2 nếu tệp đích nằm trong site/ của kho (kể cả đi qua liên kết hay ../)."""
    that = os.path.realpath(dich)
    if os.path.normcase(that).startswith(os.path.normcase(GOC) + os.sep):
        sys.stderr.write('Đã dừng, chưa ghi gì: đây là công cụ ghép cũ, chạy vào site/ sẽ mất mã mới.\n'
                         'Sửa trực tiếp site/index.html, xem README.md mục "Sửa game".\n')
        sys.exit(2)
