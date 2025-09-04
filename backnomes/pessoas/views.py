from rest_framework import viewsets, permissions
from .models import Pessoa
from .serializers import PessoaSerializer

class PessoaViewSet(viewsets.ModelViewSet):
    queryset = Pessoa.objects.order_by('id')
    serializer_class = PessoaSerializer
    permission_classes = [permissions.AllowAny]
    authentication_classes = []  # sem CSRF para facilitar no dev
